import { notFound } from "next/navigation";
import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { signInMethods } from "@/lib/auth";

export const metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  if (!signInMethods.email) notFound();
  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we'll send you a link."
      footer={<AuthLink href="/auth/signin">Back to sign in</AuthLink>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
