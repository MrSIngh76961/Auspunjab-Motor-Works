"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";

export type NewsletterAdminActionState = { error?: string; success?: boolean } | undefined;

export async function removeNewsletterSubscriber(_state: NewsletterAdminActionState, formData: FormData): Promise<NewsletterAdminActionState> {
  await verifyAdminAction("newsletter", "delete");

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing subscriber." };

  const { error } = await createServiceClient().from("newsletter_subscribers").delete().eq("id", id);
  if (error) return { error: "Could not remove this subscriber. Please try again." };

  revalidatePath("/admin/newsletter");
  return { success: true };
}
