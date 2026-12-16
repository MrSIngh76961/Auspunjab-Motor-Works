import "server-only";
import { cache } from "react";
import { verifySession } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { SERVICE_IMAGE_BUCKET } from "@/lib/services/dal";
import { getAllSlotDefsAdmin, resolveSlotLabel, type SlotDef } from "@/lib/slots/dal";

export type AdminAppointmentRecord = {
  id: string;
  appointment_date: string;
  slot_key: string;
  slot_label: string;
  slot_start_time: string;
  status: string;
  customer_notes: string | null;
  admin_notes: string | null;
  requested_date: string | null;
  requested_slot_key: string | null;
  requested_slot_label: string | null;
  requested_reason: string | null;
  created_at: string;
  customer: { id: string; name: string; phone: string | null; email: string } | null;
  vehicle: { make: string; model: string; registration_number: string } | null;
  service: { title: string } | null;
};

function normalizeRow(row: Record<string, unknown>, defs: SlotDef[]): AdminAppointmentRecord {
  const slotKey = row.slot_key as string;
  const requestedSlotKey = row.requested_slot_key as string | null;
  return {
    id: row.id as string,
    appointment_date: row.appointment_date as string,
    slot_key: slotKey,
    slot_label: resolveSlotLabel(defs, slotKey),
    slot_start_time: defs.find((d) => d.key === slotKey)?.start_time ?? "",
    status: row.status as string,
    customer_notes: row.customer_notes as string | null,
    admin_notes: row.admin_notes as string | null,
    requested_date: row.requested_date as string | null,
    requested_slot_key: requestedSlotKey,
    requested_slot_label: requestedSlotKey ? resolveSlotLabel(defs, requestedSlotKey) : null,
    requested_reason: row.requested_reason as string | null,
    created_at: row.created_at as string,
    customer: (row.users as AdminAppointmentRecord["customer"]) ?? null,
    vehicle: (row.vehicles as AdminAppointmentRecord["vehicle"]) ?? null,
    service: (row.services as AdminAppointmentRecord["service"]) ?? null
  };
}

export const getAllAppointmentsAdmin = cache(async (): Promise<AdminAppointmentRecord[]> => {
  const supabase = createServiceClient();

  const [{ data }, defs] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, appointment_date, slot_key, status, customer_notes, admin_notes, requested_date, requested_slot_key, requested_reason, created_at, users(id, name, phone, email), vehicles(make, model, registration_number), services(title)"
      )
      .order("created_at", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);

  return (data ?? []).map((row) => normalizeRow(row, defs));
});

export const getAppointmentByIdAdmin = cache(async (id: string): Promise<AdminAppointmentRecord | null> => {
  const supabase = createServiceClient();

  const [{ data }, defs] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, appointment_date, slot_key, status, customer_notes, admin_notes, requested_date, requested_slot_key, requested_reason, created_at, users(id, name, phone, email), vehicles(make, model, registration_number), services(title)"
      )
      .eq("id", id)
      .maybeSingle(),
    getAllSlotDefsAdmin()
  ]);

  return data ? normalizeRow(data, defs) : null;
});

export type CustomerAppointmentRecord = {
  id: string;
  appointment_date: string;
  slot_key: string;
  slot_label: string;
  status: string;
  customer_notes: string | null;
  admin_notes: string | null;
  requested_date: string | null;
  requested_slot_key: string | null;
  requested_slot_label: string | null;
  requested_reason: string | null;
  vehicle: { make: string; model: string; registration_number: string } | null;
  service: { title: string; imageUrl: string | null; priceFrom: number } | null;
  review: { id: string; rating: number; review_text: string; status: string; admin_notes: string | null } | null;
};

export const getMyAppointments = cache(async (): Promise<CustomerAppointmentRecord[]> => {
  const session = await verifySession();
  const supabase = createServiceClient();

  const [{ data }, defs] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, appointment_date, slot_key, status, customer_notes, admin_notes, requested_date, requested_slot_key, requested_reason, vehicles(make, model, registration_number), services(title, image_path, price_from), reviews(id, rating, review_text, status, admin_notes)"
      )
      .eq("customer_id", session.userId)
      .order("appointment_date", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);

  return (data ?? []).map((row) => {
    const r = row as unknown as {
      id: string;
      appointment_date: string;
      slot_key: string;
      status: string;
      customer_notes: string | null;
      admin_notes: string | null;
      requested_date: string | null;
      requested_slot_key: string | null;
      requested_reason: string | null;
      vehicles: { make: string; model: string; registration_number: string } | null;
      services: { title: string; image_path: string | null; price_from: number } | null;
      reviews:
        | { id: string; rating: number; review_text: string; status: string; admin_notes: string | null }[]
        | { id: string; rating: number; review_text: string; status: string; admin_notes: string | null }
        | null;
    };
    const review = Array.isArray(r.reviews) ? (r.reviews[0] ?? null) : r.reviews;
    return {
      id: r.id,
      appointment_date: r.appointment_date,
      slot_key: r.slot_key,
      slot_label: resolveSlotLabel(defs, r.slot_key),
      status: r.status,
      customer_notes: r.customer_notes,
      admin_notes: r.admin_notes,
      requested_date: r.requested_date,
      requested_slot_key: r.requested_slot_key,
      requested_slot_label: r.requested_slot_key ? resolveSlotLabel(defs, r.requested_slot_key) : null,
      requested_reason: r.requested_reason,
      vehicle: r.vehicles,
      service: r.services
        ? {
            title: r.services.title,
            imageUrl: r.services.image_path
              ? supabase.storage.from(SERVICE_IMAGE_BUCKET).getPublicUrl(r.services.image_path).data.publicUrl
              : null,
            priceFrom: r.services.price_from
          }
        : null,
      review
    };
  });
});

export type RescheduleHistoryRecord = {
  id: string;
  previous_date: string;
  previous_slot_key: string;
  previous_slot_label: string;
  new_date: string;
  new_slot_key: string;
  new_slot_label: string;
  changed_by_role: string;
  reason: string | null;
  created_at: string;
};

export const getRescheduleHistory = cache(async (appointmentId: string): Promise<RescheduleHistoryRecord[]> => {
  const supabase = createServiceClient();

  const [{ data }, defs] = await Promise.all([
    supabase
      .from("appointment_reschedule_history")
      .select("id, previous_date, previous_slot_key, new_date, new_slot_key, changed_by_role, reason, created_at")
      .eq("appointment_id", appointmentId)
      .order("created_at", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);

  return (data ?? []).map((row) => ({
    ...row,
    previous_slot_label: resolveSlotLabel(defs, row.previous_slot_key),
    new_slot_label: resolveSlotLabel(defs, row.new_slot_key)
  }));
});
