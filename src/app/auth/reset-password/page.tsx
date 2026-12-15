import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata = {
  title: "Choose a new password",
  robots: { index: false },
  referrer: "no-referrer" as const, // the address holds the reset token
};

type Props = { searchParams: Promise<{ token?: string }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Choose a new password">
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>
          This link has expired. <AuthLink href="/auth/forgot-password">Ask for a new one</AuthLink>.
        </p>
      )}
    </AuthShell>
  );
}
