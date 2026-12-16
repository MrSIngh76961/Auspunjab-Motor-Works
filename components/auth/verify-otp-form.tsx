"use client";

import { MailCheck } from "lucide-react";
import { startTransition, useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { verifySignupOtp, resendSignupOtp } from "@/app/actions/auth";

const CODE_LENGTH = 6;

function OtpBoxes({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  function setDigit(index: number, digit: string) {
    const next = [...value];
    next[index] = digit;
    onChange(next);
  }

  function handleChange(index: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setDigit(index, digit);
    if (digit && index < CODE_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Backspace") return;
    if (value[index]) {
      setDigit(index, "");
      return;
    }
    if (index > 0) {
      inputsRef.current[index - 1]?.focus();
      setDigit(index - 1, "");
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    const next = Array.from({ length: CODE_LENGTH }, (_, i) => pasted[i] ?? "");
    onChange(next);
    inputsRef.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  return (
    <div className="flex justify-center gap-2">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          value={digit}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          className="h-14 w-12 rounded-[12px] border border-[rgba(201,148,35,0.2)] bg-white/65 text-center text-2xl font-bold text-[var(--charcoal)] transition focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none"
        />
      ))}
    </div>
  );
}

export function VerifyOtpForm({ email, onBack }: { email: string; onBack: () => void }) {
  const [state, formAction, pending] = useActionState(verifySignupOtp, undefined);
  const [resendState, resendAction, resending] = useActionState(resendSignupOtp, undefined);
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(""));

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("email", email);
    formData.set("code", digits.join(""));
    startTransition(() => formAction(formData));
  }

  function handleResend() {
    const formData = new FormData();
    formData.set("email", email);
    startTransition(() => resendAction(formData));
  }

  return (
    <div>
      <MailCheck className="text-[var(--gold)]" size={30} />
      <p className="mt-4 text-[11px] font-bold tracking-[0.24em] text-[var(--gold)] uppercase">Verify your email</p>
      <h2 className="font-display mt-3 text-3xl leading-tight text-[var(--charcoal)] uppercase">Enter your code</h2>
      <p className="mt-3 text-sm leading-6 text-black/60">
        We sent a 6-digit code to <span className="font-semibold text-[var(--charcoal)]">{email}</span>. Enter it below to verify your
        email. It expires in 10 minutes.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {state?.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
        ) : null}
        {resendState?.success ? (
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            A new code has been sent.
          </p>
        ) : null}

        <div>
          <span className="mb-2 block text-center text-sm font-semibold text-[var(--charcoal)]">Verification code</span>
          <OtpBoxes value={digits} onChange={setDigits} />
        </div>

        <Button type="submit" disabled={pending || digits.some((d) => !d)} className="w-full rounded-[14px] uppercase disabled:opacity-60">
          {pending ? "Verifying..." : "Verify email"}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <button type="button" onClick={onBack} className="font-semibold text-black/55 hover:text-[var(--charcoal)]">
            Use a different email
          </button>
          <button type="button" onClick={handleResend} disabled={resending} className="font-bold text-[var(--gold)] disabled:opacity-60">
            {resending ? "Sending..." : "Resend code"}
          </button>
        </div>
      </form>
    </div>
  );
}
