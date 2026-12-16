"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { WORKSHOP_LOGO_BUCKET, NOTIFICATION_KEYS, ADMIN_NOTIFICATION_KEYS } from "@/lib/settings/dal";

export type SettingsFormState = { error?: string; success?: boolean } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGO_ACCEPT_TYPES = ["image/png", "image/jpeg"];

async function uploadLogo(supabase: ReturnType<typeof createServiceClient>, file: File) {
  const path = `${randomUUID()}.jpg`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage.from(WORKSHOP_LOGO_BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/jpeg",
    upsert: false
  });
  if (error) throw error;
  return path;
}

export async function updateWorkshopProfile(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const landline = String(formData.get("landline") ?? "").trim() || null;
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const address = String(formData.get("address") ?? "").trim();
  const website = String(formData.get("website") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (name.length < 2) return { error: "Enter the workshop name." };
  if (!phone) return { error: "Enter a phone number." };
  if (!email || !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (!address) return { error: "Enter the workshop address." };
  if (!website) return { error: "Enter the workshop website." };
  if (!description) return { error: "Enter a business description." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("workshop_settings").select("logo_path").eq("id", 1).maybeSingle();

  let logoPath = existing?.logo_path as string | null;
  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    if (!LOGO_ACCEPT_TYPES.includes(logoFile.type)) return { error: "Only PNG or JPG images are accepted." };
    try {
      const newPath = await uploadLogo(supabase, logoFile);
      if (logoPath) await supabase.storage.from(WORKSHOP_LOGO_BUCKET).remove([logoPath]);
      logoPath = newPath;
    } catch {
      return { error: "Could not upload the logo. Please try again." };
    }
  }
  if (!logoPath) return { error: "Add a workshop logo." };

  const { error } = await supabase.from("workshop_settings").upsert(
    {
      id: 1,
      name,
      logo_path: logoPath,
      phone,
      landline,
      email,
      address,
      website,
      description,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { error: "Could not save the workshop profile. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function updateBankDetails(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const bankAccountName = String(formData.get("bank_account_name") ?? "").trim();
  const bankBsb = String(formData.get("bank_bsb") ?? "").trim();
  const bankAccountNumber = String(formData.get("bank_account_number") ?? "").trim();

  const supabase = createServiceClient();
  const { error } = await supabase.from("workshop_settings").upsert(
    {
      id: 1,
      bank_account_name: bankAccountName || null,
      bank_bsb: bankBsb || null,
      bank_account_number: bankAccountNumber || null,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (error) return { error: "Could not save bank details. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

const DAY_KEYS = [0, 1, 2, 3, 4, 5, 6];

export async function updateWorkingHours(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const supabase = createServiceClient();

  const rows = DAY_KEYS.map((day) => {
    const isOpen = formData.get(`day_${day}_open`) === "on";
    const openTime = String(formData.get(`day_${day}_start`) ?? "09:00");
    const closeTime = String(formData.get(`day_${day}_end`) ?? "17:00");
    return { day_of_week: day, is_open: isOpen, open_time: openTime, close_time: closeTime };
  });

  for (const row of rows) {
    if (row.is_open && row.open_time >= row.close_time) return { error: "Each open day's start time must be before its end time." };
  }

  const { error } = await supabase.from("working_hours").upsert(rows, { onConflict: "day_of_week" });
  if (error) return { error: "Could not save working hours. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function updateNotificationSettings(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const supabase = createServiceClient();
  const values: Record<string, boolean> = {};
  for (const key of NOTIFICATION_KEYS) {
    values[key] = formData.get(`${key}_email`) === "on";
    values[`${key}_inapp`] = formData.get(`${key}_inapp`) === "on";
  }

  const { error } = await supabase.from("notification_settings").upsert({ id: 1, ...values }, { onConflict: "id" });
  if (error) return { error: "Could not save notification settings. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function updateAdminNotificationSettings(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const supabase = createServiceClient();
  const values = Object.fromEntries(ADMIN_NOTIFICATION_KEYS.map((key) => [key, formData.get(key) === "on"]));

  const { error } = await supabase.from("admin_notification_settings").upsert({ id: 1, ...values }, { onConflict: "id" });
  if (error) return { error: "Could not save admin notification settings. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function updateAppointmentSettings(_state: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await verifyAdminAction("settings", "update");

  const supabase = createServiceClient();
  const adminApprovalRequired = formData.get("admin_approval_required") === "on";

  const { error } = await supabase
    .from("appointment_settings")
    .upsert({ id: 1, admin_approval_required: adminApprovalRequired }, { onConflict: "id" });
  if (error) return { error: "Could not save appointment settings. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}
