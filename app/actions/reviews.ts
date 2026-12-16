"use server";

import { revalidatePath } from "next/cache";
import { verifySession, assertAccountActive } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { notifyAllAdmins } from "@/lib/notifications/create";

export type ReviewFormState = { error?: string; success?: boolean } | undefined;

function validateFields(formData: FormData) {
  const rating = Number(formData.get("rating"));
  const reviewText = String(formData.get("reviewText") ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Choose a star rating." } as const;
  if (reviewText.length < 5) return { error: "Tell us a little more about your experience." } as const;

  return { rating, reviewText } as const;
}

export async function submitReview(_state: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const appointmentId = String(formData.get("appointmentId") ?? "");
  if (!appointmentId) return { error: "Missing appointment." };

  const fields = validateFields(formData);
  if ("error" in fields) return fields;

  const supabase = createServiceClient();

  const { data: appointment } = await supabase.from("appointments").select("id, customer_id, status").eq("id", appointmentId).maybeSingle();
  if (!appointment || appointment.customer_id !== session.userId) return { error: "Appointment not found." };
  if (appointment.status !== "COMPLETED") return { error: "You can only review a completed service." };

  const { data: existing } = await supabase.from("reviews").select("id").eq("appointment_id", appointmentId).maybeSingle();
  if (existing) return { error: "You've already reviewed this appointment." };

  const { error } = await supabase.from("reviews").insert({
    appointment_id: appointmentId,
    customer_id: session.userId,
    rating: fields.rating,
    review_text: fields.reviewText
  });
  if (error) return { error: "Could not submit your review. Please try again." };

  await notifyAllAdmins({
    category: "Reviews",
    title: "New review submitted",
    message: `A customer left a ${fields.rating}-star review awaiting approval.`,
    relatedAppointmentId: appointmentId,
    resource: "reviews"
  });

  revalidatePath("/account/appointments");
  revalidatePath("/account/reviews");
  return { success: true };
}

export async function updateReview(_state: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const reviewId = String(formData.get("reviewId") ?? "");
  if (!reviewId) return { error: "Missing review." };

  const fields = validateFields(formData);
  if ("error" in fields) return fields;

  const supabase = createServiceClient();

  const { data: review } = await supabase.from("reviews").select("id, customer_id, status").eq("id", reviewId).maybeSingle();
  if (!review || review.customer_id !== session.userId) return { error: "Review not found." };
  if (review.status !== "PENDING") return { error: "You can only edit a review while it's pending approval." };

  const { error } = await supabase
    .from("reviews")
    .update({ rating: fields.rating, review_text: fields.reviewText, updated_at: new Date().toISOString() })
    .eq("id", reviewId);
  if (error) return { error: "Could not update your review. Please try again." };

  revalidatePath("/account/appointments");
  revalidatePath("/account/reviews");
  return { success: true };
}

export async function deleteReview(_state: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const reviewId = String(formData.get("reviewId") ?? "");
  if (!reviewId) return { error: "Missing review." };

  const supabase = createServiceClient();

  const { data: review } = await supabase.from("reviews").select("id, customer_id, status").eq("id", reviewId).maybeSingle();
  if (!review || review.customer_id !== session.userId) return { error: "Review not found." };
  if (review.status !== "PENDING") return { error: "You can only delete a review while it's pending approval." };

  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) return { error: "Could not delete your review. Please try again." };

  revalidatePath("/account/appointments");
  revalidatePath("/account/reviews");
  return { success: true };
}
