"use client";

import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";

type ResetPasswordState = { error?: string } | undefined;

export function ResetPasswordForm({
  token,
  name,
  action
}: {
  token: string;
  name: string;
  action: (state: ResetPasswordState, formData: FormData) => Promise<ResetPasswordState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="relative w-full max-w-md rounded-[28px] border border-[rgba(201,148,35,0.24)] bg-white/85 p-8 shadow-[0_28px_80px_rgba(0,0,0,0.24)] backdrop-blur-md md:p-10">
      <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Reset password</p>
      <h1 className="font-display mt-3 text-3xl leading-tight text-[var(--charcoal)] uppercase">Hi, {name}</h1>
      <p className="mt-3 text-sm leading-6 text-black/60">Choose a new password for your account.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <input type="hidden" name="token" value={token} />
        {state?.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
        ) : null}

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">New password</span>
          <span className="relative block">
            <KeyRound className="absolute top-1/2 left-4 -translate-y-1/2 text-black/35" size={18} />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Create a secure password"
              className="w-full rounded-[14px] border border-[rgba(201,148,35,0.2)] bg-white/65 px-12 py-3.5 pr-12 text-[var(--charcoal)] transition placeholder:text-black/35 focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-4 -translate-y-1/2 text-black/35 transition hover:text-[var(--gold)]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>

        <Button type="submit" disabled={pending} className="w-full rounded-[14px] uppercase disabled:opacity-60">
          {pending ? "Saving..." : "Reset password"}
        </Button>

        <p className="flex items-center gap-2 text-xs text-black/45">
          <ShieldCheck size={14} /> This link can only be used once.
        </p>
      </form>
    </div>
  );
}
