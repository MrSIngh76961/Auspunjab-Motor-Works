import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { requestAdminPasswordReset } from "@/app/actions/admin-auth";

export const metadata: Metadata = {
  title: "Forgot Password | AUS PUNJAB MOTOR",
  description: "Reset the password for your AUS PUNJAB MOTOR admin account."
};

export default function AdminForgotPasswordPage() {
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
      <ForgotPasswordForm action={requestAdminPasswordReset} backHref="/admin/login" backLabel="Back to sign in" />
    </main>
  );
}
