import "server-only";
import { randomBytes } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";
import { accountActivationEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";

export const ACTIVATION_TOKEN_TTL_DAYS = 7;

/** Issues a fresh activation token and emails the set-password link. Used on first account
 *  creation (guest booking, manual invoice) and to re-send a link after the original expired
 *  (customer's own "Forgot password" when they never set one, or an admin's manual resend).
 *  `sent` reflects whether the email actually went out (it's suppressed if the "Account Created"
 *  notification is toggled off, or if this customer has opted out of emails) -- a caller that
 *  gives the user direct feedback (the admin resend button) should check it instead of assuming
 *  success just because the token was issued. */
export async function sendAccountActivationLink(userId: string, name: string, email: string): Promise<{ activationPath: string; sent: boolean }> {
  const supabase = createServiceClient();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + ACTIVATION_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from("account_activation_tokens").insert({ user_id: userId, token, expires_at: expiresAt });

  const activationPath = `/activate?token=${token}`;
  const activation = await accountActivationEmail({ name, activationUrl: `${await getAppUrl()}${activationPath}` });
  const { sent } = await sendEmail({ to: email, ...activation, notificationKey: "account_activation", userId });

  return { activationPath, sent };
}

export type ActivationCheck = { valid: true; name: string } | { valid: false; reason: "invalid" | "used" | "expired" };

export async function checkActivationToken(token: string): Promise<ActivationCheck> {
  const supabase = createServiceClient();

  const { data: tokenRow } = await supabase
    .from("account_activation_tokens")
    .select("user_id, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();

  if (!tokenRow) return { valid: false, reason: "invalid" };
  if (tokenRow.used_at) return { valid: false, reason: "used" };
  if (new Date(tokenRow.expires_at) < new Date()) return { valid: false, reason: "expired" };

  const { data: user } = await supabase.from("users").select("name").eq("id", tokenRow.user_id).maybeSingle();
  return { valid: true, name: user?.name ?? "there" };
}
