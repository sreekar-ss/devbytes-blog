import Link from "next/link";
import { desc, like, or } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { setRole } from "./actions";

export const metadata = { title: "People" };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function PeoplePage({ searchParams }: Props) {
  await requireAdmin();
  const q = (await searchParams).q?.trim() ?? "";
  const people = await db
    .select()
    .from(users)
    .where(q ? or(like(users.name, `%${q}%`), like(users.email, `%${q}%`)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(100);

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <Link
        href="/dashboard/admin"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to analytics
      </Link>
      <h1 className="text-3xl font-bold tracking-tight mb-2">People</h1>
      <p className="text-[var(--muted)] mb-6">
        Everyone starts as a reader. Only authors can write and publish posts. Showing the newest 100.
      </p>

      <form className="mb-6">
        <input
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search by name or email"
          placeholder="Search by name or email"
          className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] focus:outline-none focus:border-[var(--accent)]"
        />
      </form>

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--surface)] border-b border-[var(--border)]">
            <tr>
              <th className="text-left px-6 py-3 font-semibold">Person</th>
              <th className="text-left px-6 py-3 font-semibold">Joined</th>
              <th className="text-left px-6 py-3 font-semibold">Role</th>
              <th className="px-6 py-3">
                <span className="sr-only">Change role</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {people.map((person) => {
              const newRole = person.role === "author" ? "reader" : "author";
              return (
                <tr key={person.id}>
                  <td className="px-6 py-4">
                    <p className="font-medium">{person.name}</p>
                    <p className="text-[var(--muted)]">{person.email}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">{formatDate(person.createdAt)}</td>
                  <td className="px-6 py-4 capitalize">{person.role}</td>
                  <td className="px-6 py-4 text-right">
                    {person.role !== "admin" && (
                      <form action={setRole.bind(null, person.id, newRole)}>
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg border border-[var(--border)] font-medium hover:bg-[var(--surface)] transition-colors whitespace-nowrap"
                        >
                          {newRole === "author" ? "Make author" : "Remove author"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
