"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { OFFER_IMAGE_BUCKET } from "@/lib/offers/dal";

export type OfferFormState = { error?: string; success?: boolean } | undefined;

function readFields(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    discountLabel: String(formData.get("discountLabel") ?? "").trim(),
    code: String(formData.get("code") ?? "").trim(),
    validFrom: String(formData.get("validFrom") ?? ""),
    validTo: String(formData.get("validTo") ?? ""),
    status: String(formData.get("status") ?? "Active")
  };
}

function validate(fields: ReturnType<typeof readFields>): string | null {
  if (fields.title.length < 2) return "Enter the offer title.";
  if (fields.description.length < 10) return "Enter a longer description.";
  if (fields.discountLabel.length < 1) return "Enter a discount label (e.g. 15% OFF).";
  if (!fields.validFrom) return "Choose a valid-from date.";
  if (!fields.validTo) return "Choose a valid-to date.";
  if (fields.validFrom > fields.validTo) return "Valid-from date must be on or before the valid-to date.";
  if (!["Active", "Inactive"].includes(fields.status)) return "Choose a valid status.";
  return null;
}

async function uploadOfferImage(supabase: ReturnType<typeof createServiceClient>, file: File) {
  const path = `${randomUUID()}.jpg`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage.from(OFFER_IMAGE_BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/jpeg",
    upsert: false
  });
  if (error) throw error;
  return path;
}

export async function addOffer(_state: OfferFormState, formData: FormData): Promise<OfferFormState> {
  await verifyAdminAction("offers", "create");
  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();

  const imageFile = formData.get("image");
  if (!(imageFile instanceof File) || imageFile.size === 0) return { error: "Add a photo for the offer." };

  let imagePath: string;
  try {
    imagePath = await uploadOfferImage(supabase, imageFile);
  } catch {
    return { error: "Could not upload the offer image. Please try again." };
  }

  const { error } = await supabase.from("offers").insert({
    title: fields.title,
    description: fields.description,
    discount_label: fields.discountLabel,
    code: fields.code || null,
    valid_from: fields.validFrom,
    valid_to: fields.validTo,
    status: fields.status,
    image_path: imagePath
  });

  if (error) return { error: "Could not add the offer. Please try again." };

  revalidatePath("/admin/offers");
  revalidatePath("/account/offers");
  return { success: true };
}

export async function updateOffer(_state: OfferFormState, formData: FormData): Promise<OfferFormState> {
  await verifyAdminAction("offers", "update");
  const offerId = String(formData.get("id") ?? "");
  if (!offerId) return { error: "Missing offer." };

  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("offers").select("id, image_path").eq("id", offerId).is("deleted_at", null).maybeSingle();
  if (!existing) return { error: "Offer not found." };

  let imagePath = existing.image_path as string | null;
  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      const newPath = await uploadOfferImage(supabase, imageFile);
      if (imagePath) await supabase.storage.from(OFFER_IMAGE_BUCKET).remove([imagePath]);
      imagePath = newPath;
    } catch {
      return { error: "Could not upload the offer image. Please try again." };
    }
  }

  const { error } = await supabase
    .from("offers")
    .update({
      title: fields.title,
      description: fields.description,
      discount_label: fields.discountLabel,
      code: fields.code || null,
      valid_from: fields.validFrom,
      valid_to: fields.validTo,
      status: fields.status,
      image_path: imagePath
    })
    .eq("id", offerId);

  if (error) return { error: "Could not update the offer. Please try again." };

  revalidatePath("/admin/offers");
  revalidatePath("/account/offers");
  return { success: true };
}

export async function duplicateOffer(_state: OfferFormState, formData: FormData): Promise<OfferFormState> {
  await verifyAdminAction("offers", "create");
  const offerId = String(formData.get("id") ?? "");
  if (!offerId) return { error: "Missing offer." };

  const supabase = createServiceClient();
  const { data: existing } = await supabase
    .from("offers")
    .select("title, description, discount_label, code, valid_from, valid_to, status, image_path")
    .eq("id", offerId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return { error: "Offer not found." };

  let imagePath: string | null = null;
  if (existing.image_path) {
    imagePath = `${randomUUID()}.jpg`;
    const { error: copyError } = await supabase.storage.from(OFFER_IMAGE_BUCKET).copy(existing.image_path, imagePath);
    if (copyError) imagePath = existing.image_path;
  }

  const { error } = await supabase.from("offers").insert({
    title: `${existing.title} (Copy)`,
    description: existing.description,
    discount_label: existing.discount_label,
    code: existing.code,
    valid_from: existing.valid_from,
    valid_to: existing.valid_to,
    status: "Inactive",
    image_path: imagePath
  });

  if (error) return { error: "Could not duplicate the offer." };

  revalidatePath("/admin/offers");
  return { success: true };
}
