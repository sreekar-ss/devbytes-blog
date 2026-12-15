import Link from "next/link";

export const metadata = {
  title: "Authentication error",
};

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
      <div className="text-center max-w-md mx-auto px-6">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
          <span className="text-red-500 text-3xl">!</span>
        </div>
        <h1 className="text-2xl font-bold mb-3">Sign-in didn&apos;t work</h1>
        <p className="text-[var(--muted)] mb-8">
          We couldn&apos;t sign you in. If you already have an account with this
          email, sign in the way you did before.
        </p>
        <Link
          href="/auth/signin"
          className="inline-flex items-center px-6 py-3 bg-[var(--card-border)] rounded-xl hover:bg-[var(--card-hover)] transition-colors"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}

