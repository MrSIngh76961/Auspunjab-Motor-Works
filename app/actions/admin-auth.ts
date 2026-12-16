"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import type { AuthFormState } from "@/app/actions/auth";
import { EMAIL_RE } from "@/lib/validation";
import { sendEmail } from "@/lib/email/send";
import { passwordResetEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";

const PASSWORD_RESET_TOKEN_TTL_HOURS = 2;

export async function adminLogin(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = createServiceClient();
  const { data: user } = await supabase
    .from("users")
    .select("id, password_hash, role, admin_role, is_active")
    .eq("email", email)
    .maybeSingle();

  if (!user || user.role !== "admin") return { error: "Invalid email or password." };
  if (!user.is_active) return { error: "This admin account has been disabled." };

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { error: "Invalid email or password." };

  const remember = formData.get("remember") === "on";
  await createSession(user.id, user.role, remember, user.admin_role ?? undefined);
  redirect("/admin");
}

export type PasswordResetRequestState = { error?: string; success?: boolean } | undefined;

export async function requestAdminPasswordReset(_state: PasswordResetRequestState, formData: FormData): Promise<PasswordResetRequestState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const supabase = createServiceClient();
  const { data: user } = await supabase.from("users").select("id, name, role").eq("email", email).maybeSingle();

  if (user && user.role === "admin") {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_HOURS * 60 * 60 * 1000).toISOString();
    await supabase.from("password_reset_tokens").insert({ user_id: user.id, token, expires_at: expiresAt });

    const appUrl = await getAppUrl();
    const { subject, html } = await passwordResetEmail({ name: user.name, resetUrl: `${appUrl}/admin/reset-password?token=${token}` });
    await sendEmail({ to: email, subject, html });
  }

  return { success: true };
}

export type ResetPasswordFormState = { error?: string } | undefined;

export async function resetAdminPassword(_state: ResetPasswordFormState, formData: FormData): Promise<ResetPasswordFormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!token) return { error: "Invalid reset link." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();
  const { data: tokenRow } = await supabase
    .from("password_reset_tokens")
    .select("id, user_id, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();

  if (!tokenRow) return { error: "This reset link is invalid." };
  if (tokenRow.used_at) return { error: "This reset link has already been used. Please request a new one." };
  if (new Date(tokenRow.expires_at) < new Date()) return { error: "This reset link has expired. Please request a new one." };

  const { data: user } = await supabase.from("users").select("role").eq("id", tokenRow.user_id).maybeSingle();
  if (!user || user.role !== "admin") return { error: "This reset link is invalid." };

  const passwordHash = await hashPassword(password);
  const { error: updateError } = await supabase.from("users").update({ password_hash: passwordHash }).eq("id", tokenRow.user_id);
  if (updateError) return { error: "Could not reset your password. Please try again." };

  await supabase.from("password_reset_tokens").update({ used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  redirect("/admin/login");
}
