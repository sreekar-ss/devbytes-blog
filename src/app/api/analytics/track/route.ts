import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { posts, readingSessions } from "@/lib/db/schema";
import { detectBot } from "@/lib/analytics/bot-detection";
import { getHashedClientIp } from "@/lib/analytics/session";

const MAX_SECONDS = 6 * 60 * 60;

const isId = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 100;

const clamp = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(0, Math.round(v)))
    : 0;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!isId(body?.viewId) || !isId(body.postId) || !isId(body.sessionId)) {
      return NextResponse.json({ error: "Invalid view" }, { status: 400 });
    }

    const [post] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, body.postId), eq(posts.published, true)));
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const timeSpent = clamp(body.timeSpent, MAX_SECONDS);
    const scrollDepth = clamp(body.scrollDepth, 100);
    const userAgent = request.headers.get("user-agent") || "unknown";
    const { isBot } = detectBot(userAgent, { timeSpent, scrollDepth });

    // Taken from the login cookie: an id in the request body could be faked
    const user = await getCurrentUser();
    const now = new Date();

    // One row per view. Later reports of the same view only raise its numbers.
    await db
      .insert(readingSessions)
      .values({
        id: body.viewId,
        userId: user?.id ?? null,
        postId: post.id,
        sessionId: body.sessionId,
        startedAt: new Date(now.getTime() - timeSpent * 1000),
        endedAt: now,
        timeSpent,
        scrollDepth,
        isBot,
        userAgent: userAgent.slice(0, 500),
        referrer:
          typeof body.source === "string" && body.source
            ? body.source.slice(0, 100)
            : null,
        ipHash: await getHashedClientIp(request.headers),
      })
      .onConflictDoUpdate({
        target: readingSessions.id,
        set: {
          endedAt: now,
          timeSpent: sql`max(${readingSessions.timeSpent}, ${timeSpent})`,
          scrollDepth: sql`max(${readingSessions.scrollDepth}, ${scrollDepth})`,
        },
      });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Analytics tracking error:", error);
    return NextResponse.json(
      { error: "Failed to track view" },
      { status: 500 }
    );
  }
}
