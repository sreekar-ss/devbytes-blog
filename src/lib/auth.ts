import { randomBytes } from "crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, inArray, notExists, notLike, sql } from "drizzle-orm";
import { db } from "./db";
import { accounts, rateLimits, sessions, users, verifications } from "./db/schema";
import { isEmailConfigured, sendActionEmail } from "./email";
import { siteConfig } from "./utils";

const siteHost = new URL(siteConfig.url).hostname.replace(/^www\./, "");

const { AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET } =
  process.env;

/** Which sign-in methods have their settings in place. */
export const signInMethods = {
  email: isEmailConfigured,
  github: Boolean(AUTH_GITHUB_ID && AUTH_GITHUB_SECRET),
  google: Boolean(AUTH_GOOGLE_ID && AUTH_GOOGLE_SECRET),
};

/**
 * Authors from before reader accounts have a user row but no linked login. The
 * first time one signs in with GitHub, connect them by GitHub username, as the old
 * login did. Afterwards GitHub's permanent account id is used, never the name.
 *
 * Anyone can own any GitHub username, so this works only for names listed in
 * ALLOWED_AUTHORS, and never for the sample accounts that the seed script creates.
 */
async function connectExistingAuthor(profile: { id: string | number; login: string }) {
  const invited = (process.env.ALLOWED_AUTHORS ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase());
  if (!invited.includes(profile.login.toLowerCase())) return;

  const [author] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        sql`lower(${users.githubUsername}) = ${profile.login.toLowerCase()}`,
        inArray(users.role, ["author", "admin"]),
        notLike(users.email, "%@example.com"),
        notExists(
          db
            .select({ one: sql`1` })
            .from(accounts)
            .where(eq(accounts.userId, users.id))
        )
      )
    );
  if (!author) return;

  const now = new Date();
  await db
    .insert(accounts)
    .values({
      id: crypto.randomUUID(),
      userId: author.id,
      providerId: "github",
      accountId: String(profile.id),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}

export const auth = betterAuth({
  appName: siteConfig.name,
  secret: process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET,
  // Links in emails are built from the address in use, so only known hosts count
  baseURL: {
    allowedHosts: [
      siteHost,
      `www.${siteHost}`,
      ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []),
      ...(process.env.VERCEL_BRANCH_URL ? [process.env.VERCEL_BRANCH_URL] : []),
      ...(process.env.VERCEL ? [] : ["localhost:*"]),
    ],
    protocol: process.env.VERCEL ? "https" : "auto",
  },
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
      rateLimit: rateLimits,
    },
  }),
  user: {
    additionalFields: {
      // input: false means nobody can set these through sign-up
      role: { type: "string", required: false, input: false },
      githubUsername: { type: "string", required: false, input: false },
      bio: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => ({
          data: {
            ...user,
            name: user.name.trim().slice(0, 100) || "Reader",
            // Sign-up accepts any image address, so keep only ones from Google or GitHub
            image: ctx?.path === "/sign-up/email" ? null : user.image,
            role: "reader",
            githubUsername: `reader-${randomBytes(6).toString("hex")}`,
          },
        }),
      },
    },
  },
  emailAndPassword: {
    enabled: isEmailConfigured,
    requireEmailVerification: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) =>
      sendActionEmail({
        to: user.email,
        subject: `Reset your ${siteConfig.name} password`,
        intro: "Use this button to choose a new password. The link works for 1 hour.",
        buttonLabel: "Reset password",
        url,
        outro: "If you didn't ask for this, you can ignore this email. Your password stays the same.",
      }),
  },
  emailVerification: {
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) =>
      sendActionEmail({
        to: user.email,
        subject: `Confirm your email for ${siteConfig.name}`,
        intro: "Confirm your email address to finish creating your account. The link works for 1 hour.",
        buttonLabel: "Confirm email",
        url,
        outro: "If you didn't create an account, you can ignore this email.",
      }),
  },
  socialProviders: {
    ...(signInMethods.github && {
      github: {
        clientId: AUTH_GITHUB_ID!,
        clientSecret: AUTH_GITHUB_SECRET!,
        mapProfileToUser: async (profile) => {
          await connectExistingAuthor(profile);
          return {};
        },
      },
    }),
    ...(signInMethods.google && {
      google: { clientId: AUTH_GOOGLE_ID!, clientSecret: AUTH_GOOGLE_SECRET! },
    }),
  },
  // Kept in the database because each server instance has its own memory
  rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database" },
  // Names are changed through our own form, which checks them
  disabledPaths: ["/update-user"],
  onAPIError: { errorURL: "/auth/error" },
});
