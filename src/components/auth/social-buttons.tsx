"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { explainError, FormError } from "./form-parts";

type Provider = "google" | "github";
const names: Record<Provider, string> = { google: "Google", github: "GitHub" };

export function SocialButtons({ providers, next }: { providers: Provider[]; next: string }) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: Provider) {
    setBusy(provider);
    setError(null);
    const result = await authClient.signIn.social({
      provider,
      callbackURL: next,
      errorCallbackURL: "/auth/error",
    });
    if (result.error) {
      setError(explainError(result.error));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {providers.map((provider) => (
        <button
          key={provider}
          type="button"
          onClick={() => signIn(provider)}
          disabled={busy !== null}
          className="w-full px-6 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] font-semibold hover:bg-[var(--surface)] transition-colors disabled:opacity-60"
        >
          {busy === provider ? "One moment…" : `Continue with ${names[provider]}`}
        </button>
      ))}
      <FormError message={error} />
    </div>
  );
}
