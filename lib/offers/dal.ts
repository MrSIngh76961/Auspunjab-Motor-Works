import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

export const OFFER_IMAGE_BUCKET = "offer-images";

export type PublicOffer = {
  title: string;
  description: string;
  image: string;
  validFrom: string;
  validTo: string;
  code: string | null;
};

export type AdminOfferRecord = {
  id: string;
  title: string;
  description: string;
  discount_label: string;
  code: string | null;
  valid_from: string;
  valid_to: string;
  status: "Active" | "Inactive";
  image_path: string | null;
  imageUrl: string | null;
  displayStatus: "Active" | "Inactive" | "Expired" | "Scheduled";
};

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

function computeDisplayStatus(row: { status: "Active" | "Inactive"; valid_from: string; valid_to: string }): AdminOfferRecord["displayStatus"] {
  const today = todayInMelbourne();
  if (row.valid_to < today) return "Expired";
  if (row.status === "Active" && row.valid_from > today) return "Scheduled";
  return row.status;
}

export const getActiveOffers = cache(async (): Promise<PublicOffer[]> => {
  const supabase = createServiceClient();
  const today = todayInMelbourne();
  const { data } = await supabase
    .from("offers")
    .select("title, description, code, valid_from, valid_to, image_path")
    .eq("status", "Active")
    .lte("valid_from", today)
    .gte("valid_to", today)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => ({
    title: row.title,
    description: row.description,
    code: row.code,
    validFrom: formatDate(row.valid_from),
    validTo: formatDate(row.valid_to),
    image: row.image_path ? supabase.storage.from(OFFER_IMAGE_BUCKET).getPublicUrl(row.image_path).data.publicUrl : ""
  }));
});

export const getAllOffersAdmin = cache(async (): Promise<AdminOfferRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("offers")
    .select("id, title, description, discount_label, code, valid_from, valid_to, status, image_path")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => ({
    ...row,
    imageUrl: row.image_path ? supabase.storage.from(OFFER_IMAGE_BUCKET).getPublicUrl(row.image_path).data.publicUrl : null,
    displayStatus: computeDisplayStatus(row)
  }));
});
