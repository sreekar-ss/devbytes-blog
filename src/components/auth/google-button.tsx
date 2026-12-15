"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { explainError, FormError } from "./form-parts";

export function GoogleButton({ next }: { next: string }) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setIsBusy(true);
    setError(null);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      errorCallbackURL: "/auth/error",
    });
    if (result.error) {
      setError(explainError(result.error));
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={signIn}
        disabled={isBusy}
        className="w-full px-6 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] font-semibold hover:bg-[var(--surface)] transition-colors disabled:opacity-60"
      >
        {isBusy ? "One moment…" : "Continue with Google"}
      </button>
      <FormError message={error} />
    </div>
  );
}
