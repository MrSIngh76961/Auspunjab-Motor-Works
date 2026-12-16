import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { checkPasswordResetToken } from "@/lib/auth/password-reset-dal";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { resetAdminPassword } from "@/app/actions/admin-auth";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Reset Password | AUS PUNJAB MOTOR",
  description: "Set a new password for your AUS PUNJAB MOTOR admin account."
};

const REASON_MESSAGE: Record<string, string> = {
  invalid: "This password reset link is invalid.",
  used: "This password reset link has already been used. Please request a new one.",
  expired: "This password reset link has expired. Please request a new one."
};

export default async function AdminResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const result = token ? await checkPasswordResetToken(token, "admin") : ({ valid: false, reason: "invalid" } as const);

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-24"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(10,22,20,0.88), rgba(21,47,40,0.72) 46%, rgba(12,18,16,0.86)), url('https://images.unsplash.com/photo-1727893141025-35d62b3f4a03?q=80&w=1611&auto=format&fit=crop')",
        backgroundPosition: "center",
        backgroundSize: "cover"
      }}
    >
      {result.valid ? (
        <ResetPasswordForm token={token as string} name={result.name} action={resetAdminPassword} />
      ) : (
        <div className="w-full max-w-md rounded-[28px] border border-[rgba(201,148,35,0.24)] bg-white/85 p-10 text-center shadow-[0_28px_80px_rgba(0,0,0,0.24)] backdrop-blur-md">
          <ShieldAlert className="mx-auto text-[var(--gold)]" size={36} />
          <h1 className="font-display mt-4 text-2xl text-[var(--charcoal)] uppercase">Link not valid</h1>
          <p className="mt-3 text-sm text-black/60">{REASON_MESSAGE[result.reason]}</p>
          <Button href="/admin/forgot-password" className="mt-6 w-full rounded-[14px] uppercase">
            Request a new link
          </Button>
        </div>
      )}
    </main>
  );
}
