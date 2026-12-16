"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { SERVICE_IMAGE_BUCKET } from "@/lib/services/dal";

export type ServiceFormState = { error?: string; success?: boolean } | undefined;

function slugify(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function readFields(formData: FormData) {
  const inclusions = String(formData.get("inclusions") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    title: String(formData.get("title") ?? "").trim(),
    category: String(formData.get("category") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    priceFrom: Number(formData.get("priceFrom")),
    duration: String(formData.get("duration") ?? "").trim(),
    inclusions
  };
}

function validate(fields: ReturnType<typeof readFields>): string | null {
  if (fields.title.length < 2) return "Enter the service title.";
  if (fields.category.length < 1) return "Enter a category.";
  if (fields.description.length < 10) return "Enter a longer description.";
  if (!Number.isFinite(fields.priceFrom) || fields.priceFrom < 0) return "Enter a valid starting price.";
  if (fields.duration.length < 1) return "Enter the duration.";
  if (fields.inclusions.length === 0) return "Add at least one inclusion.";
  return null;
}

async function uploadServiceImage(supabase: ReturnType<typeof createServiceClient>, slug: string, file: File) {
  const path = `${slug}/${randomUUID()}.jpg`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage.from(SERVICE_IMAGE_BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/jpeg",
    upsert: false
  });
  if (error) throw error;
  return path;
}

export async function addService(_state: ServiceFormState, formData: FormData): Promise<ServiceFormState> {
  await verifyAdminAction("services", "create");
  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();
  const slug = slugify(fields.title);

  const { data: existingSlug } = await supabase.from("services").select("id").eq("slug", slug).maybeSingle();
  if (existingSlug) return { error: "A service with this title already exists." };

  const imageFile = formData.get("image");
  if (!(imageFile instanceof File) || imageFile.size === 0) return { error: "Add a photo for the service." };

  let imagePath: string;
  try {
    imagePath = await uploadServiceImage(supabase, slug, imageFile);
  } catch {
    return { error: "Could not upload the service image. Please try again." };
  }

  const { error } = await supabase.from("services").insert({
    slug,
    title: fields.title,
    category: fields.category,
    description: fields.description,
    price_from: fields.priceFrom,
    duration: fields.duration,
    inclusions: fields.inclusions,
    status: "Active",
    image_path: imagePath
  });

  if (error) return { error: "Could not add the service. Please try again." };

  revalidatePath("/admin/services");
  revalidatePath("/");
  return { success: true };
}

export async function updateService(_state: ServiceFormState, formData: FormData): Promise<ServiceFormState> {
  await verifyAdminAction("services", "update");
  const serviceId = String(formData.get("id") ?? "");
  if (!serviceId) return { error: "Missing service." };

  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("services")
    .select("id, slug, image_path")
    .eq("id", serviceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return { error: "Service not found." };

  let imagePath = existing.image_path as string | null;
  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      const newPath = await uploadServiceImage(supabase, existing.slug, imageFile);
      if (imagePath) await supabase.storage.from(SERVICE_IMAGE_BUCKET).remove([imagePath]);
      imagePath = newPath;
    } catch {
      return { error: "Could not upload the service image. Please try again." };
    }
  }

  const { error } = await supabase
    .from("services")
    .update({
      title: fields.title,
      category: fields.category,
      description: fields.description,
      price_from: fields.priceFrom,
      duration: fields.duration,
      inclusions: fields.inclusions,
      image_path: imagePath
    })
    .eq("id", serviceId);

  if (error) return { error: "Could not update the service. Please try again." };

  revalidatePath("/admin/services");
  revalidatePath("/");
  return { success: true };
}

export async function toggleServiceStatus(_state: ServiceFormState, formData: FormData): Promise<ServiceFormState> {
  await verifyAdminAction("services", "update");
  const serviceId = String(formData.get("id") ?? "");
  if (!serviceId) return { error: "Missing service." };

  const supabase = createServiceClient();
  const { data: existing } = await supabase.from("services").select("id, status").eq("id", serviceId).is("deleted_at", null).maybeSingle();
  if (!existing) return { error: "Service not found." };

  const nextStatus = existing.status === "Active" ? "Inactive" : "Active";
  const { error } = await supabase.from("services").update({ status: nextStatus }).eq("id", serviceId);
  if (error) return { error: "Could not update the service status." };

  revalidatePath("/admin/services");
  revalidatePath("/");
  return { success: true };
}

export async function deleteService(_state: ServiceFormState, formData: FormData): Promise<ServiceFormState> {
  await verifyAdminAction("services", "delete");
  const serviceId = String(formData.get("id") ?? "");
  if (!serviceId) return { error: "Missing service." };

  const supabase = createServiceClient();
  const { data: existing } = await supabase.from("services").select("id").eq("id", serviceId).is("deleted_at", null).maybeSingle();
  if (!existing) return { error: "Service not found." };

  const { error } = await supabase.from("services").update({ deleted_at: new Date().toISOString() }).eq("id", serviceId);
  if (error) return { error: "Could not remove the service." };

  revalidatePath("/admin/services");
  revalidatePath("/");
  return { success: true };
}
