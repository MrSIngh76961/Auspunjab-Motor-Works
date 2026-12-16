"use server";

import { revalidatePath } from "next/cache";
import { getSessionPayload } from "@/lib/auth/session";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyAdminAction } from "@/lib/auth/dal";
import { notifyAllCustomers } from "@/lib/notifications/create";

export type SendNotificationFormState = { error?: string; success?: boolean; recipientCount?: number } | undefined;

export async function sendNotificationToAllCustomers(
  _prevState: SendNotificationFormState,
  formData: FormData
): Promise<SendNotificationFormState> {
  await verifyAdminAction("notifications", "create");

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (title.length < 2) return { error: "Enter a notification title." };
  if (message.length < 5) return { error: "Enter a longer message." };

  const recipientCount = await notifyAllCustomers({ category: "Announcement", title, message });
  revalidatePath("/admin/notifications");

  return { success: true, recipientCount };
}

// Role-agnostic (see lib/notifications/dal.ts) -- both customers and admins mark their own
// notifications read, so this must not redirect based on role.
export async function markNotificationRead(notificationId: string) {
  const session = await getSessionPayload();
  if (!session?.userId) return;

  const supabase = createServiceClient();
  await supabase.from("notifications").update({ is_read: true }).eq("id", notificationId).eq("user_id", session.userId);

  revalidatePath("/account/notifications");
}

export async function markAllNotificationsRead() {
  const session = await getSessionPayload();
  if (!session?.userId) return;

  const supabase = createServiceClient();
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", session.userId).eq("is_read", false);

  revalidatePath("/account/notifications");
}
