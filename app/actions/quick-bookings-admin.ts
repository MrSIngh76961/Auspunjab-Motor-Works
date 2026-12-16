"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";

export type QuickBookingActionState = { error?: string; success?: boolean } | undefined;

const VALID_STATUSES = ["New", "Contacted", "Converted", "Closed"];

export async function updateQuickBookingStatus(_state: QuickBookingActionState, formData: FormData): Promise<QuickBookingActionState> {
  await verifyAdminAction("quick-bookings", "update");

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNotes = String(formData.get("adminNotes") ?? "").trim();

  if (!id) return { error: "Missing enquiry." };
  if (!VALID_STATUSES.includes(status)) return { error: "Invalid status." };

  const { error } = await createServiceClient()
    .from("quick_bookings")
    .update({ status, admin_notes: adminNotes || null })
    .eq("id", id);
  if (error) return { error: "Could not update this enquiry. Please try again." };

  revalidatePath("/admin/quick-bookings");
  return { success: true };
}
