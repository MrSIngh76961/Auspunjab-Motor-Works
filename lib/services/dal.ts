import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import type { Service } from "@/types/content";

export const SERVICE_IMAGE_BUCKET = "service-images";

export type AdminServiceRecord = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  price_from: number;
  duration: string;
  inclusions: string[];
  status: "Active" | "Inactive";
  image_path: string | null;
  imageUrl: string | null;
};

function toPublicService(row: AdminServiceRecord): Service {
  return {
    slug: row.slug,
    title: row.title,
    category: row.category,
    description: row.description,
    image: row.imageUrl ?? "",
    priceFrom: row.price_from,
    duration: row.duration,
    inclusions: row.inclusions
  };
}

function withImageUrl(supabase: ReturnType<typeof createServiceClient>, row: Omit<AdminServiceRecord, "imageUrl">): AdminServiceRecord {
  return {
    ...row,
    imageUrl: row.image_path ? supabase.storage.from(SERVICE_IMAGE_BUCKET).getPublicUrl(row.image_path).data.publicUrl : null
  };
}

export const getFeaturedServices = cache(async (): Promise<Service[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("services")
    .select("id, slug, title, category, description, price_from, duration, inclusions, status, image_path")
    .eq("status", "Active")
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(6);

  return (data ?? []).map((row) => toPublicService(withImageUrl(supabase, row)));
});

export const getAllServices = cache(async (): Promise<Service[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("services")
    .select("id, slug, title, category, description, price_from, duration, inclusions, status, image_path")
    .eq("status", "Active")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => toPublicService(withImageUrl(supabase, row)));
});

export const getServiceBySlug = cache(async (slug: string): Promise<Service | null> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("services")
    .select("id, slug, title, category, description, price_from, duration, inclusions, status, image_path")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  return data ? toPublicService(withImageUrl(supabase, data)) : null;
});

export const getAllServicesAdmin = cache(async (): Promise<AdminServiceRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("services")
    .select("id, slug, title, category, description, price_from, duration, inclusions, status, image_path")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => withImageUrl(supabase, row));
});

export type ServiceOption = { id: string; title: string };

/** Active, non-deleted services as {id, title} — for admin pickers (e.g. manual invoice). */
export const getActiveServiceOptions = cache(async (): Promise<ServiceOption[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("services")
    .select("id, title")
    .eq("status", "Active")
    .is("deleted_at", null)
    .order("title", { ascending: true });

  return (data ?? []) as ServiceOption[];
});
