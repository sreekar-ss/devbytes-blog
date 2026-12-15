"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthLink } from "./auth-shell";
import { explainError, Field, FormError, SubmitButton } from "./form-parts";

const MIN_PASSWORD = 10;

type Result = { error: { code?: string; status?: number } | null };

/** Runs a form's request and keeps its busy and error state. */
function useAuthForm(send: (form: FormData) => Promise<Result>, onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const result = await send(form);
      if (result.error) setError(explainError(result.error));
      else onDone();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, onSubmit };
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      {children}
    </div>
  );
}

export function SignInForm({ next }: { next: string }) {
  const form = useAuthForm(
    (data) =>
      authClient.signIn.email({
        email: String(data.get("email")),
        password: String(data.get("password")),
        callbackURL: next,
      }),
    () => window.location.assign(next)
  );

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <FormError message={form.error} />
      <SubmitButton busy={form.busy}>Sign in</SubmitButton>
      <p className="text-sm text-center">
        <AuthLink href="/auth/forgot-password">Forgot your password?</AuthLink>
      </p>
    </form>
  );
}

export function SignUpForm({ next }: { next: string }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const form = useAuthForm(
    (data) =>
      authClient.signUp.email({
        name: String(data.get("name")),
        email,
        password: String(data.get("password")),
        callbackURL: next,
      }),
    () => setSentTo(email)
  );

  if (sentTo) {
    return (
      <Notice>
        <p className="font-semibold mb-1">Check your email</p>
        <p className="text-sm text-[var(--muted)]">
          If {sentTo} can be used for a new account, a confirmation link is on its way. Already have an
          account? <AuthLink href="/auth/signin">Sign in</AuthLink>.
        </p>
      </Notice>
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <Field label="Name" name="name" autoComplete="name" maxLength={100} required />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={128}
        hint={`At least ${MIN_PASSWORD} characters`}
        required
      />
      <FormError message={form.error} />
      <SubmitButton busy={form.busy}>Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [isSent, setIsSent] = useState(false);
  const form = useAuthForm(
    (data) =>
      authClient.requestPasswordReset({
        email: String(data.get("email")),
        redirectTo: "/auth/reset-password",
      }),
    () => setIsSent(true)
  );

  if (isSent) {
    return (
      <Notice>
        <p className="font-semibold mb-1">Check your email</p>
        <p className="text-sm text-[var(--muted)]">
          If there&apos;s an account with that address, a reset link is on its way.
        </p>
      </Notice>
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <FormError message={form.error} />
      <SubmitButton busy={form.busy}>Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [isDone, setIsDone] = useState(false);
  const form = useAuthForm(
    (data) => authClient.resetPassword({ newPassword: String(data.get("password")), token }),
    () => setIsDone(true)
  );

  if (isDone) {
    return (
      <Notice>
        Your password is changed. <AuthLink href="/auth/signin">Sign in</AuthLink>
      </Notice>
    );
  }

  return (
    <form onSubmit={form.onSubmit} className="space-y-4">
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={128}
        hint={`At least ${MIN_PASSWORD} characters`}
        required
      />
      <FormError message={form.error} />
      <SubmitButton busy={form.busy}>Change password</SubmitButton>
    </form>
  );
}
