import "server-only";
import { createServiceClient } from "@/lib/supabase/server";

export type PasswordResetCheck = { valid: true; name: string } | { valid: false; reason: "invalid" | "used" | "expired" };

export async function checkPasswordResetToken(token: string, expectedRole: "customer" | "admin"): Promise<PasswordResetCheck> {
  const supabase = createServiceClient();

  const { data: tokenRow } = await supabase
    .from("password_reset_tokens")
    .select("user_id, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();

  if (!tokenRow) return { valid: false, reason: "invalid" };
  if (tokenRow.used_at) return { valid: false, reason: "used" };
  if (new Date(tokenRow.expires_at) < new Date()) return { valid: false, reason: "expired" };

  const { data: user } = await supabase.from("users").select("name, role").eq("id", tokenRow.user_id).maybeSingle();
  if (!user || user.role !== expectedRole) return { valid: false, reason: "invalid" };

  return { valid: true, name: user.name };
}
