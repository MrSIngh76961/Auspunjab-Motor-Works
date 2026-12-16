"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession, assertAccountActive, CUSTOMER_AVATAR_BUCKET } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export type ProfileFormState = { error?: string; success?: boolean } | undefined;

const CONTACT_OPTIONS = ["Email", "Phone", "SMS"];
const AVATAR_ACCEPT_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function uploadAvatar(supabase: ReturnType<typeof createServiceClient>, userId: string, file: File) {
  const path = `${userId}/${randomUUID()}.jpg`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage.from(CUSTOMER_AVATAR_BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/jpeg",
    upsert: false
  });
  if (error) throw error;
  return path;
}

export async function updateProfile(_state: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const preferredContact = String(formData.get("preferredContact") ?? "Email");

  if (name.length < 2) return { error: "Enter your full name." };
  if (!CONTACT_OPTIONS.includes(preferredContact)) return { error: "Choose a valid contact preference." };

  const supabase = createServiceClient();

  const update: Record<string, unknown> = { name, phone, address, preferred_contact: preferredContact };

  const avatarFile = formData.get("avatar");
  if (avatarFile instanceof File && avatarFile.size > 0) {
    if (!AVATAR_ACCEPT_TYPES.includes(avatarFile.type)) return { error: "Only PNG, JPG, or WEBP images are accepted." };

    const { data: existing } = await supabase.from("users").select("avatar_path").eq("id", session.userId).maybeSingle();

    let avatarPath: string;
    try {
      avatarPath = await uploadAvatar(supabase, session.userId, avatarFile);
    } catch {
      return { error: "Could not upload your profile picture. Please try again." };
    }
    if (existing?.avatar_path) await supabase.storage.from(CUSTOMER_AVATAR_BUCKET).remove([existing.avatar_path]);
    update.avatar_path = avatarPath;
  }

  const { error } = await supabase.from("users").update(update).eq("id", session.userId);

  if (error) return { error: "Could not update your profile. Please try again." };

  revalidatePath("/account/profile");
  revalidatePath("/account");
  return { success: true };
}

export async function changePassword(_state: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword) return { error: "Enter your current password." };
  if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };
  if (newPassword !== confirmPassword) return { error: "New password and confirmation do not match." };

  const supabase = createServiceClient();
  const { data: user } = await supabase.from("users").select("password_hash").eq("id", session.userId).maybeSingle();
  if (!user?.password_hash) return { error: "Could not verify your account. Please try again." };

  const valid = await verifyPassword(currentPassword, user.password_hash);
  if (!valid) return { error: "Current password is incorrect." };

  const passwordHash = await hashPassword(newPassword);
  const { error } = await supabase.from("users").update({ password_hash: passwordHash }).eq("id", session.userId);
  if (error) return { error: "Could not update your password. Please try again." };

  return { success: true };
}

export async function updateSettings(_state: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);
  const supabase = createServiceClient();

  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: session.userId,
      email_notifications: formData.get("email_notifications") === "on",
      sms_notifications: formData.get("sms_notifications") === "on",
      appointment_reminders: formData.get("appointment_reminders") === "on",
      marketing_offers: formData.get("marketing_offers") === "on"
    },
    { onConflict: "user_id" }
  );

  if (error) return { error: "Could not save your settings. Please try again." };

  revalidatePath("/account/settings");
  return { success: true };
}
