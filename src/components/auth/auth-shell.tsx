import Link from "next/link";

type AuthShellProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="max-w-md mx-auto px-6 py-16 md:py-24">
      <h1 className="text-3xl font-bold tracking-tight mb-2">{title}</h1>
      {description && <p className="text-[var(--muted)] mb-8">{description}</p>}
      {children}
      {footer && <div className="mt-8 text-sm text-[var(--muted)]">{footer}</div>}
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-[var(--accent)] hover:underline">
      {children}
    </Link>
  );
}
