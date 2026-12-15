import { redirect } from "next/navigation";
import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/auth-forms";
import { SocialButtons } from "@/components/auth/social-buttons";
import { signInMethods } from "@/lib/auth";
import { safePath } from "@/lib/safe-path";
import { canWrite, getCurrentUser } from "@/lib/session";
import { siteConfig } from "@/lib/utils";

export const metadata = { title: "Sign in", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  if (user) redirect(canWrite(user) ? "/dashboard" : "/account");

  const next = safePath((await searchParams).next);
  const providers = (["google", "github"] as const).filter((p) => signInMethods[p]);

  return (
    <AuthShell
      title="Sign in"
      description={`Welcome back to ${siteConfig.name}.`}
      footer={
        <>
          New here?{" "}
          <AuthLink href={`/auth/signup?next=${encodeURIComponent(next)}`}>Create an account</AuthLink>
        </>
      }
    >
      <div className="space-y-6">
        <SocialButtons providers={providers} next={next} />
        {signInMethods.email && (
          <>
            <p className="text-center text-sm text-[var(--muted)]">or use your email</p>
            <SignInForm next={next} />
          </>
        )}
      </div>
    </AuthShell>
  );
}
