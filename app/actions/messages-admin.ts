"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";

export type ContactMessageActionState = { error?: string; success?: boolean } | undefined;

const VALID_STATUSES = ["New", "Read", "Replied"];

export async function updateContactMessageStatus(_state: ContactMessageActionState, formData: FormData): Promise<ContactMessageActionState> {
  await verifyAdminAction("messages", "update");

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNotes = String(formData.get("adminNotes") ?? "").trim();

  if (!id) return { error: "Missing message." };
  if (!VALID_STATUSES.includes(status)) return { error: "Invalid status." };

  const { error } = await createServiceClient()
    .from("contact_messages")
    .update({ status, admin_notes: adminNotes || null })
    .eq("id", id);
  if (error) return { error: "Could not update this message. Please try again." };

  revalidatePath("/admin/messages");
  return { success: true };
}
