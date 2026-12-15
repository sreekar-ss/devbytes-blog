import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "./db";
import { users, type User } from "./db/schema";

/** The signed-in person's current database row, or null. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  return user ?? null;
});

export const canWrite = (user: User | null) =>
  user?.role === "author" || user?.role === "admin";

/** For pages: sends signed-out people to sign in. */
export async function requireUser(): Promise<User> {
  return (await getCurrentUser()) ?? redirect("/auth/signin");
}

/** For pages and actions behind the writing dashboard. Readers go to their account. */
export async function requireAuthor(): Promise<User> {
  const user = await requireUser();
  if (!canWrite(user)) redirect("/account");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireAuthor();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}
