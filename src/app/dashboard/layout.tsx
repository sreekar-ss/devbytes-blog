import { requireAuthor } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuthor();

  return <>{children}</>;
}

