import { redirect } from "next/navigation";
import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/auth-forms";
import { GoogleButton } from "@/components/auth/google-button";
import { signInMethods } from "@/lib/auth";
import { safePath } from "@/lib/safe-path";
import { getCurrentUser } from "@/lib/session";
import { siteConfig } from "@/lib/utils";

export const metadata = { title: "Create an account", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function SignUpPage({ searchParams }: Props) {
  if (await getCurrentUser()) redirect("/account");

  const next = safePath((await searchParams).next);

  return (
    <AuthShell
      title="Create an account"
      description={`Join ${siteConfig.name} as a reader.`}
      footer={
        <>
          Already have an account?{" "}
          <AuthLink href={`/auth/signin?next=${encodeURIComponent(next)}`}>Sign in</AuthLink>
        </>
      }
    >
      <div className="space-y-6">
        {signInMethods.google && <GoogleButton next={next} />}
        {signInMethods.google && signInMethods.email && (
          <p className="text-center text-sm text-[var(--muted)]">or use your email</p>
        )}
        {signInMethods.email && <SignUpForm next={next} />}
        {!signInMethods.google && !signInMethods.email && (
          <p>Sign-in isn&apos;t set up on this copy of the site.</p>
        )}
      </div>
    </AuthShell>
  );
}
