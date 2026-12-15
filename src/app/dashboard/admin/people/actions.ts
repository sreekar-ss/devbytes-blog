"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/utils";

/** A public handle for a new author: made from their name. */
async function pickHandle(userId: string, name: string): Promise<string> {
  const handle = slugify(name).slice(0, 40) || "author";
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.githubUsername, handle), ne(users.id, userId)));
  return taken ? `${handle}-${userId.slice(0, 6).toLowerCase()}` : handle;
}

export async function setRole(userId: string, role: "reader" | "author") {
  const admin = await requireAdmin();
  if (role !== "reader" && role !== "author") throw new Error("Unknown role");

  const [person] = await db.select().from(users).where(eq(users.id, userId));
  // Admins are changed in the database only, so nobody can lock everyone out here
  if (!person || person.id === admin.id || person.role === "admin") return;

  const needsHandle = role === "author" && person.githubUsername.startsWith("reader-");
  await db
    .update(users)
    .set({
      role,
      updatedAt: new Date(),
      ...(needsHandle && { githubUsername: await pickHandle(person.id, person.name) }),
    })
    .where(eq(users.id, userId));
  revalidatePath("/dashboard/admin/people");
}
