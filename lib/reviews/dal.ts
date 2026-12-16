import "server-only";
import { cache } from "react";
import { verifySession } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import type { Review } from "@/types/content";

export type ReviewRecord = {
  id: string;
  appointment_id: string;
  rating: number;
  review_text: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
  customer: { name: string } | null;
  vehicle: { make: string; model: string } | null;
  service: { title: string } | null;
};

function normalizeRow(row: Record<string, unknown>): ReviewRecord {
  const appointment = row.appointments as { vehicles: { make: string; model: string } | null; services: { title: string } | null } | null;
  return {
    id: row.id as string,
    appointment_id: row.appointment_id as string,
    rating: Number(row.rating),
    review_text: row.review_text as string,
    status: row.status as string,
    admin_notes: row.admin_notes as string | null,
    created_at: row.created_at as string,
    customer: (row.users as ReviewRecord["customer"]) ?? null,
    vehicle: appointment?.vehicles ?? null,
    service: appointment?.services ?? null
  };
}

const SELECT =
  "id, appointment_id, rating, review_text, status, admin_notes, created_at, users(name), appointments(vehicles(make, model), services(title))";

export const getAllReviewsAdmin = cache(async (): Promise<ReviewRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("reviews").select(SELECT).order("created_at", { ascending: false });
  return (data ?? []).map(normalizeRow);
});

export const getMyReviews = cache(async (): Promise<ReviewRecord[]> => {
  const session = await verifySession();
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("reviews")
    .select(SELECT)
    .eq("customer_id", session.userId)
    .order("created_at", { ascending: false });
  return (data ?? []).map(normalizeRow);
});

export const getPublishedReviews = cache(async (): Promise<Review[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("reviews")
    .select("rating, review_text, users(name), appointments(vehicles(make, model))")
    .eq("status", "PUBLISHED")
    .order("created_at", { ascending: false })
    .limit(6);

  return (data ?? []).map((row) => {
    const r = row as unknown as {
      rating: number;
      review_text: string;
      users: { name: string } | null;
      appointments: { vehicles: { make: string; model: string } | null } | null;
    };
    return {
      name: r.users?.name ?? "Customer",
      vehicle: r.appointments?.vehicles ? `${r.appointments.vehicles.make} ${r.appointments.vehicles.model}` : "",
      rating: r.rating,
      quote: r.review_text
    };
  });
});
