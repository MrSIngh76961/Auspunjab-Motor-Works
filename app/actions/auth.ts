"use server";

import { randomBytes, randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession, getSessionPayload } from "@/lib/auth/session";
import { EMAIL_RE } from "@/lib/validation";
import { sendEmail } from "@/lib/email/send";
import { passwordResetEmail, signupOtpEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";
import { notifyAllAdmins } from "@/lib/notifications/create";
import { sendAccountActivationLink } from "@/lib/activation/dal";

const PASSWORD_RESET_TOKEN_TTL_HOURS = 2;
const SIGNUP_OTP_TTL_MINUTES = 10;
const SIGNUP_OTP_MAX_ATTEMPTS = 5;

export type AuthFormState = { error?: string; pendingEmail?: string } | undefined;

async function issueSignupOtp(userId: string, name: string, email: string) {
  const supabase = createServiceClient();

  await supabase.from("email_otps").update({ consumed_at: new Date().toISOString() }).eq("user_id", userId).is("consumed_at", null);

  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + SIGNUP_OTP_TTL_MINUTES * 60 * 1000).toISOString();
  await supabase.from("email_otps").insert({ user_id: userId, code, expires_at: expiresAt });

  const { subject, html } = await signupOtpEmail({ name, code });
  await sendEmail({ to: email, subject, html, notificationKey: "account_activation" });
}

export async function authenticate(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";

  if (mode === "signup") {
    return signup(formData);
  }

  return login(formData);
}

async function signup(formData: FormData): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { error: "Enter your full name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const passwordHash = await hashPassword(password);
  const { data: user, error } = await supabase
    .from("users")
    .insert({ name, email, password_hash: passwordHash, email_verified: false })
    .select("id, role")
    .single();

  if (error || !user) return { error: "Could not create your account. Please try again." };

  await issueSignupOtp(user.id, name, email);
  return { pendingEmail: email };
}

async function login(formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = createServiceClient();
  const { data: user } = await supabase
    .from("users")
    .select("id, name, password_hash, role, is_active, email_verified")
    .eq("email", email)
    .maybeSingle();

  if (!user || user.role === "admin") return { error: "Invalid email or password." };
  if (!user.password_hash) return { error: "Please activate your account first using the link from your booking confirmation." };

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { error: "Invalid email or password." };

  if (!user.is_active) return { error: "This account has been disabled. Please contact us for assistance." };

  if (!user.email_verified) {
    await issueSignupOtp(user.id, user.name, email);
    return { pendingEmail: email };
  }

  const remember = formData.get("remember") === "on";
  await createSession(user.id, user.role, remember);
  redirect("/account");
}

export type VerifyOtpState = { error?: string } | undefined;

export async function verifySignupOtp(_state: VerifyOtpState, formData: FormData): Promise<VerifyOtpState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const code = String(formData.get("code") ?? "").trim();

  if (!email) return { error: "Missing email address." };
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code." };

  const supabase = createServiceClient();
  const { data: user } = await supabase.from("users").select("id, name, role, email_verified").eq("email", email).maybeSingle();
  if (!user || user.role !== "customer") return { error: "Account not found." };
  if (user.email_verified) return { error: "This account is already verified. Please sign in." };

  const { data: otp } = await supabase
    .from("email_otps")
    .select("id, code, expires_at, attempts")
    .eq("user_id", user.id)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otp) return { error: "No active code found. Please request a new one." };
  if (new Date(otp.expires_at) < new Date()) return { error: "This code has expired. Please request a new one." };
  if (otp.attempts >= SIGNUP_OTP_MAX_ATTEMPTS) return { error: "Too many incorrect attempts. Please request a new code." };

  if (otp.code !== code) {
    await supabase
      .from("email_otps")
      .update({ attempts: otp.attempts + 1 })
      .eq("id", otp.id);
    return { error: "Incorrect code. Please try again." };
  }

  await supabase.from("email_otps").update({ consumed_at: new Date().toISOString() }).eq("id", otp.id);
  await supabase.from("users").update({ email_verified: true }).eq("id", user.id);

  await notifyAllAdmins({
    category: "Customers",
    title: "New customer registered",
    message: `${user.name ?? "A customer"} verified their account.`,
    notificationKey: "new_customer_registration",
    actionPath: "/admin/customers",
    resource: "customers"
  });

  await createSession(user.id, user.role, true);
  redirect("/account");
}

export type ResendOtpState = { error?: string; success?: boolean } | undefined;

export async function resendSignupOtp(_state: ResendOtpState, formData: FormData): Promise<ResendOtpState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const supabase = createServiceClient();
  const { data: user } = await supabase.from("users").select("id, name, role, email_verified").eq("email", email).maybeSingle();
  if (user && user.role === "customer" && !user.email_verified) {
    await issueSignupOtp(user.id, user.name, email);
  }

  return { success: true };
}

export type PasswordResetRequestState = { error?: string; success?: boolean } | undefined;

export async function requestPasswordReset(_state: PasswordResetRequestState, formData: FormData): Promise<PasswordResetRequestState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const supabase = createServiceClient();
  const { data: user } = await supabase.from("users").select("id, name, role, password_hash").eq("email", email).maybeSingle();

  if (user && user.role === "customer") {
    if (user.password_hash) {
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_HOURS * 60 * 60 * 1000).toISOString();
      await supabase.from("password_reset_tokens").insert({ user_id: user.id, token, expires_at: expiresAt });

      const appUrl = await getAppUrl();
      const { subject, html } = await passwordResetEmail({ name: user.name, resetUrl: `${appUrl}/reset-password?token=${token}` });
      await sendEmail({ to: email, subject, html });
    } else {
      // Account was created (guest booking / manual invoice) but never activated -- there's no
      // password to reset yet, so re-issue a fresh activation link instead of silently doing
      // nothing. This is also how a customer recovers from their original 7-day link expiring.
      await sendAccountActivationLink(user.id, user.name, email);
    }
  }

  return { success: true };
}

export type ResetPasswordFormState = { error?: string } | undefined;

export async function resetPassword(_state: ResetPasswordFormState, formData: FormData): Promise<ResetPasswordFormState> {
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
  if (!user || user.role !== "customer") return { error: "This reset link is invalid." };

  const passwordHash = await hashPassword(password);
  const { error: updateError } = await supabase.from("users").update({ password_hash: passwordHash }).eq("id", tokenRow.user_id);
  if (updateError) return { error: "Could not reset your password. Please try again." };

  await supabase.from("password_reset_tokens").update({ used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  redirect("/auth");
}

export async function logout() {
  const session = await getSessionPayload();
  await deleteSession();
  redirect(session?.role === "admin" ? "/admin/login" : "/auth");
}
