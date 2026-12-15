/**
 * Analytics database queries
 */

import { db } from "@/lib/db";
import { readingSessions, analyticsEvents, posts, users } from "@/lib/db/schema";
import { eq, and, avg, countDistinct, desc, inArray, isNull, notInArray, notLike, or, sql, gte, count, sum } from "drizzle-orm";
import { siteConfig } from "@/lib/utils";

/**
 * Get user reading statistics
 */
export async function getUserReadingStats(userId: string) {
  // Get all reading sessions for user
  const sessions = await db
    .select({
      id: readingSessions.id,
      postId: readingSessions.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      startedAt: readingSessions.startedAt,
      timeSpent: readingSessions.timeSpent,
      scrollDepth: readingSessions.scrollDepth,
    })
    .from(readingSessions)
    .leftJoin(posts, eq(readingSessions.postId, posts.id))
    .where(and(eq(readingSessions.userId, userId), eq(readingSessions.isBot, false)))
    .orderBy(desc(readingSessions.startedAt))
    .limit(100);

  // Calculate total reading time
  const totalTimeResult = await db
    .select({ total: sum(readingSessions.timeSpent) })
    .from(readingSessions)
    .where(and(eq(readingSessions.userId, userId), eq(readingSessions.isBot, false)));

  const totalReadingTime = Number(totalTimeResult[0]?.total || 0);

  // Get unique posts read count
  const uniquePostsResult = await db
    .select({ count: count() })
    .from(
      db
        .selectDistinct({ postId: readingSessions.postId })
        .from(readingSessions)
        .where(and(eq(readingSessions.userId, userId), eq(readingSessions.isBot, false)))
        .as("unique_posts")
    );

  const uniquePostsRead = uniquePostsResult[0]?.count || 0;

  return {
    sessions,
    totalReadingTime,
    uniquePostsRead,
    totalSessions: sessions.length,
  };
}

/**
 * Get reading history grouped by date
 */
export async function getUserReadingHistory(userId: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const sessions = await db
    .select({
      date: sql<string>`date(${readingSessions.startedAt}, 'unixepoch')`,
      timeSpent: sum(readingSessions.timeSpent),
      sessionCount: count(),
    })
    .from(readingSessions)
    .where(
      and(
        eq(readingSessions.userId, userId),
        eq(readingSessions.isBot, false),
        gte(readingSessions.startedAt, startDate)
      )
    )
    .groupBy(sql`date(${readingSessions.startedAt}, 'unixepoch')`)
    .orderBy(sql`date(${readingSessions.startedAt}, 'unixepoch')`);

  return sessions;
}

/**
 * Get admin analytics - site-wide metrics
 *
 * Views by signed-in authors are left out, so your own visits don't count as
 * readers. Views by signed-in readers do count.
 */
export async function getAdminAnalytics(days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const authorIds = db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.role, ["author", "admin"]));
  const inRange = and(
    gte(readingSessions.startedAt, startDate),
    or(
      isNull(readingSessions.userId),
      notInArray(readingSessions.userId, authorIds)
    )
  );
  const byReaders = and(inRange, eq(readingSessions.isBot, false));
  const day = sql<string>`date(${readingSessions.startedAt}, 'unixepoch')`;

  const [readers] = await db
    .select({
      views: count(),
      uniqueReaders: countDistinct(readingSessions.sessionId),
      avgTime: avg(readingSessions.timeSpent),
    })
    .from(readingSessions)
    .where(byReaders);

  const [bots] = await db
    .select({ views: count() })
    .from(readingSessions)
    .where(and(inRange, eq(readingSessions.isBot, true)));

  const topPosts = await db
    .select({
      postId: readingSessions.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      views: count(),
      uniqueReaders: countDistinct(readingSessions.sessionId),
      avgTime: avg(readingSessions.timeSpent),
      avgScroll: avg(readingSessions.scrollDepth),
    })
    .from(readingSessions)
    .leftJoin(posts, eq(readingSessions.postId, posts.id))
    .where(byReaders)
    .groupBy(readingSessions.postId, posts.title, posts.slug)
    .orderBy(desc(count()))
    .limit(10);

  const viewsByDay = await db
    .select({ date: day, views: count() })
    .from(readingSessions)
    .where(byReaders)
    .groupBy(day);

  // Days without views have no row, so fill them in with 0
  const found = new Map(viewsByDay.map((d) => [d.date, d.views]));
  const dailyViews = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return { date, views: found.get(date) ?? 0 };
  });

  // Older rows hold this site's own address as the referrer: not a real source
  const ownSite = new URL(siteConfig.url).hostname.replace(/^www\./, "");
  const source = sql<string>`coalesce(${readingSessions.referrer}, 'Direct or unknown')`;
  const topSources = await db
    .select({ source, views: count() })
    .from(readingSessions)
    .where(
      and(byReaders, notLike(source, `%${ownSite}%`))
    )
    .groupBy(source)
    .orderBy(desc(count()))
    .limit(10);

  return {
    views: readers.views,
    uniqueReaders: readers.uniqueReaders,
    avgTime: Math.round(Number(readers.avgTime ?? 0)),
    botViews: bots.views,
    topPosts,
    dailyViews,
    topSources,
  };
}

/**
 * Get bot traffic breakdown
 */
export async function getBotTraffic(days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const botSessions = await db
    .select({
      userAgent: readingSessions.userAgent,
      count: count(),
    })
    .from(readingSessions)
    .where(and(gte(readingSessions.startedAt, startDate), eq(readingSessions.isBot, true)))
    .groupBy(readingSessions.userAgent)
    .orderBy(desc(count()))
    .limit(20);

  return botSessions;
}

/**
 * Get AI endpoint usage (llms.txt, /api/posts)
 */
export async function getAIEndpointUsage(days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const endpointUsage = await db
    .select({
      eventType: analyticsEvents.eventType,
      path: analyticsEvents.path,
      isBot: analyticsEvents.isBot,
      count: count(),
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.createdAt, startDate))
    .groupBy(analyticsEvents.eventType, analyticsEvents.path, analyticsEvents.isBot)
    .orderBy(desc(count()));

  return endpointUsage;
}

/**
 * Get user bookmarks
 */
export async function getUserBookmarks(userId: string) {
  const { userBookmarks } = await import("@/lib/db/schema");

  const bookmarks = await db
    .select({
      postId: userBookmarks.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      postExcerpt: posts.excerpt,
      createdAt: userBookmarks.createdAt,
    })
    .from(userBookmarks)
    .leftJoin(posts, eq(userBookmarks.postId, posts.id))
    .where(eq(userBookmarks.userId, userId))
    .orderBy(desc(userBookmarks.createdAt));

  return bookmarks;
}
