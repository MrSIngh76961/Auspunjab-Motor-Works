"use server";

import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { notifyAllAdmins } from "@/lib/notifications/create";

export type ActivateFormState = { error?: string } | undefined;

export async function activateAccount(_state: ActivateFormState, formData: FormData): Promise<ActivateFormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!token) return { error: "Invalid activation link." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();
  const { data: tokenRow } = await supabase
    .from("account_activation_tokens")
    .select("id, user_id, expires_at, used_at, users(is_active)")
    .eq("token", token)
    .maybeSingle();

  if (!tokenRow) return { error: "This activation link is invalid." };
  if (tokenRow.used_at) return { error: "This activation link has already been used. Please log in instead." };
  if (new Date(tokenRow.expires_at) < new Date()) return { error: "This activation link has expired. Please contact us to get a new one." };
  if ((tokenRow.users as unknown as { is_active: boolean } | null)?.is_active === false) {
    return { error: "This account has been disabled. Please contact us for assistance." };
  }

  const passwordHash = await hashPassword(password);
  const { data: user, error: updateError } = await supabase
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", tokenRow.user_id)
    .select("name")
    .single();
  if (updateError) return { error: "Could not activate your account. Please try again." };

  await supabase.from("account_activation_tokens").update({ used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  await notifyAllAdmins({
    category: "Customers",
    title: "New customer registered",
    message: `${user?.name ?? "A customer"} activated their account.`,
    notificationKey: "new_customer_registration",
    actionPath: "/admin/customers",
    resource: "customers"
  });

  await createSession(tokenRow.user_id, "customer", true);
  redirect("/account");
}
