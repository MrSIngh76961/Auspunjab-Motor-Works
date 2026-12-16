"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications/create";

export type ReviewActionState = { error?: string; success?: boolean } | undefined;

export async function approveReview(_state: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  await verifyAdminAction("reviews", "update");

  const reviewId = String(formData.get("reviewId") ?? "");
  if (!reviewId) return { error: "Missing review." };

  const supabase = createServiceClient();
  const { data: review } = await supabase.from("reviews").select("id, customer_id, status").eq("id", reviewId).maybeSingle();
  if (!review) return { error: "Review not found." };
  if (review.status !== "PENDING") return { error: `Cannot approve a review that is ${review.status}.` };

  const { error } = await supabase.from("reviews").update({ status: "PUBLISHED", updated_at: new Date().toISOString() }).eq("id", reviewId);
  if (error) return { error: "Could not approve this review. Please try again." };

  await createNotification({
    userId: review.customer_id,
    category: "Reviews",
    title: "Your review is live",
    message: "Thanks for your feedback! Your review has been published on our site."
  });

  revalidatePath("/admin/reviews");
  revalidatePath("/");
  return { success: true };
}

export async function rejectReview(_state: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  await verifyAdminAction("reviews", "update");

  const reviewId = String(formData.get("reviewId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reviewId) return { error: "Missing review." };

  const supabase = createServiceClient();
  const { data: review } = await supabase.from("reviews").select("id, customer_id, status").eq("id", reviewId).maybeSingle();
  if (!review) return { error: "Review not found." };
  if (review.status !== "PENDING") return { error: `Cannot reject a review that is ${review.status}.` };

  const { error } = await supabase
    .from("reviews")
    .update({ status: "REJECTED", admin_notes: reason || null, updated_at: new Date().toISOString() })
    .eq("id", reviewId);
  if (error) return { error: "Could not reject this review. Please try again." };

  await createNotification({
    userId: review.customer_id,
    category: "Reviews",
    title: "Your review was not approved",
    message: `Your review could not be published.${reason ? ` Reason: ${reason}` : ""}`
  });

  revalidatePath("/admin/reviews");
  return { success: true };
}

export async function unpublishReview(_state: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  await verifyAdminAction("reviews", "update");

  const reviewId = String(formData.get("reviewId") ?? "");
  if (!reviewId) return { error: "Missing review." };

  const supabase = createServiceClient();
  const { data: review } = await supabase.from("reviews").select("id, status").eq("id", reviewId).maybeSingle();
  if (!review) return { error: "Review not found." };
  if (review.status !== "PUBLISHED") return { error: `Only a published review can be unpublished (this one is ${review.status}).` };

  const { error } = await supabase.from("reviews").update({ status: "HIDDEN", updated_at: new Date().toISOString() }).eq("id", reviewId);
  if (error) return { error: "Could not unpublish this review. Please try again." };

  revalidatePath("/admin/reviews");
  revalidatePath("/");
  return { success: true };
}

export async function republishReview(_state: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  await verifyAdminAction("reviews", "update");

  const reviewId = String(formData.get("reviewId") ?? "");
  if (!reviewId) return { error: "Missing review." };

  const supabase = createServiceClient();
  const { data: review } = await supabase.from("reviews").select("id, status").eq("id", reviewId).maybeSingle();
  if (!review) return { error: "Review not found." };
  if (review.status !== "HIDDEN") return { error: `Only a hidden review can be re-published (this one is ${review.status}).` };

  const { error } = await supabase.from("reviews").update({ status: "PUBLISHED", updated_at: new Date().toISOString() }).eq("id", reviewId);
  if (error) return { error: "Could not re-publish this review. Please try again." };

  revalidatePath("/admin/reviews");
  revalidatePath("/");
  return { success: true };
}
