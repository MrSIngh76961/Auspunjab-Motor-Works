"use client";

import Link from "next/link";
import { Mail, MailCheck } from "lucide-react";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";

type ForgotPasswordState = { error?: string; success?: boolean } | undefined;

export function ForgotPasswordForm({
  action,
  backHref,
  backLabel
}: {
  action: (state: ForgotPasswordState, formData: FormData) => Promise<ForgotPasswordState>;
  backHref: string;
  backLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="relative w-full max-w-md rounded-[28px] border border-[rgba(201,148,35,0.24)] bg-white/85 p-8 shadow-[0_28px_80px_rgba(0,0,0,0.24)] backdrop-blur-md md:p-10">
      {state?.success ? (
        <div className="text-center">
          <MailCheck className="mx-auto text-[var(--gold)]" size={36} />
          <h1 className="font-display mt-4 text-2xl text-[var(--charcoal)] uppercase">Check your email</h1>
          <p className="mt-3 text-sm leading-6 text-black/60">
            If an account exists for that email address, we&apos;ve sent a link to reset your password. The link is valid for 2 hours.
          </p>
          <Button href={backHref} className="mt-6 w-full rounded-[14px] uppercase">
            {backLabel}
          </Button>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Forgot password</p>
          <h1 className="font-display mt-3 text-3xl leading-tight text-[var(--charcoal)] uppercase">Reset your password</h1>
          <p className="mt-3 text-sm leading-6 text-black/60">
            Enter the email address on your account and we&apos;ll send you a link to reset your password.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {state?.error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
            ) : null}

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Email Address</span>
              <span className="relative block">
                <Mail className="absolute top-1/2 left-4 -translate-y-1/2 text-black/35" size={18} />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-[14px] border border-[rgba(201,148,35,0.2)] bg-white/65 px-12 py-3.5 text-[var(--charcoal)] transition placeholder:text-black/35 focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none"
                />
              </span>
            </label>

            <Button type="submit" disabled={pending} className="w-full rounded-[14px] uppercase disabled:opacity-60">
              {pending ? "Sending..." : "Send reset link"}
            </Button>

            <p className="text-center text-sm text-black/55">
              <Link href={backHref} className="font-bold text-[var(--gold)]">
                {backLabel}
              </Link>
            </p>
          </form>
        </>
      )}
    </div>
  );
}
