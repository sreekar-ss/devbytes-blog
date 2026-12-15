import { randomBytes } from "crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { accounts, rateLimits, sessions, users, verifications } from "./db/schema";
import { isEmailConfigured, sendActionEmail } from "./email";
import { siteConfig } from "./utils";

const siteHost = new URL(siteConfig.url).hostname.replace(/^www\./, "");

const { AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET } = process.env;

/** Which sign-in methods have their settings in place. */
export const signInMethods = {
  email: isEmailConfigured,
  google: Boolean(AUTH_GOOGLE_ID && AUTH_GOOGLE_SECRET),
};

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
            // Sign-up accepts any image address, so keep only ones from Google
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
    // The reset link proves the address is theirs, so don't ask to confirm it again.
    // This is also how authors from the old GitHub login get their first password.
    onPasswordReset: async ({ user }) => {
      await db
        .update(users)
        .set({ emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    },
    // The sign-up page never says that an address is taken, so tell its owner by email
    onExistingUserSignUp: async ({ user }) =>
      sendActionEmail({
        to: user.email,
        subject: `You already have an account on ${siteConfig.name}`,
        intro: "Someone tried to create an account with this email, but you already have one. If it was you, choose a password or reset it here.",
        buttonLabel: "Set a password",
        url: new URL("/auth/forgot-password", siteConfig.url).href,
        outro: "If it wasn't you, you can ignore this email.",
      }),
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
    ...(signInMethods.google && {
      google: {
        clientId: AUTH_GOOGLE_ID!,
        clientSecret: AUTH_GOOGLE_SECRET!,
        prompt: "select_account", // always ask which account to use
      },
    }),
  },
  // Kept in the database because each server instance has its own memory
  rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database" },
  // Names are changed through our own form, which checks them
  disabledPaths: ["/update-user"],
  onAPIError: { errorURL: "/auth/error" },
});
