import Link from "next/link";
import { eq } from "drizzle-orm";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { db } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { canWrite, requireUser } from "@/lib/session";
import { updateName } from "./actions";

export const metadata = { title: "Your account", robots: { index: false } };

const methodNames: Record<string, string> = {
  credential: "Email and password",
  github: "GitHub",
  google: "Google",
};

export default async function AccountPage() {
  const user = await requireUser();
  const linked = await db
    .select({ providerId: accounts.providerId })
    .from(accounts)
    .where(eq(accounts.userId, user.id));

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Your account</h1>
        <SignOutButton />
      </div>

      <div className="glass-card p-6 md:p-8 space-y-6">
        <form action={updateName} className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium">
            Name
          </label>
          <div className="flex gap-3">
            <input
              id="name"
              name="name"
              defaultValue={user.name}
              maxLength={100}
              autoComplete="name"
              required
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              Save
            </button>
          </div>
        </form>
        <div>
          <p className="text-sm font-medium">Email</p>
          <p className="text-[var(--muted)] break-all">{user.email}</p>
        </div>
        <div>
          <p className="text-sm font-medium">Sign-in methods</p>
          <p className="text-[var(--muted)]">
            {linked.map((a) => methodNames[a.providerId] ?? a.providerId).join(", ")}
          </p>
        </div>
      </div>

      {canWrite(user) && (
        <p className="mt-6 text-sm">
          <Link href="/dashboard" className="font-medium text-[var(--accent)] hover:underline">
            Go to the writing dashboard
          </Link>
        </p>
      )}
    </div>
  );
}
