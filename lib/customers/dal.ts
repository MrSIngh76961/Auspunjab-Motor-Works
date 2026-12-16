import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import { getAllSlotDefsAdmin, resolveSlotLabel } from "@/lib/slots/dal";
import { CUSTOMER_AVATAR_BUCKET } from "@/lib/auth/dal";

export type CustomerRecord = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
  is_active: boolean;
  /** Has this customer ever set a password? False means their activation link was never used
   *  (either still pending or expired) -- "Resend activation email" only makes sense then. */
  activated: boolean;
  vehicleCount: number;
  appointmentCount: number;
  lastServiceDate: string | null;
  avatarUrl: string | null;
};

export type CustomerAppointmentSummary = {
  id: string;
  appointment_date: string;
  slot_key: string;
  slot_label: string;
  status: string;
  service: string | null;
  vehicle: string | null;
};

export type CustomerVehicleSummary = {
  id: string;
  make: string;
  model: string;
  registration_number: string;
};

export type CustomerDetail = CustomerRecord & {
  vehicles: CustomerVehicleSummary[];
  appointments: CustomerAppointmentSummary[];
};

export const getAllCustomersAdmin = cache(async (): Promise<CustomerRecord[]> => {
  const supabase = createServiceClient();

  const [{ data: users }, { data: vehicles }, { data: appointments }] = await Promise.all([
    supabase
      .from("users")
      .select("id, name, email, phone, created_at, is_active, avatar_path, password_hash")
      .eq("role", "customer")
      .order("created_at", { ascending: false }),
    supabase.from("vehicles").select("customer_id").is("deleted_at", null),
    supabase.from("appointments").select("customer_id, status, appointment_date")
  ]);

  const vehicleCounts = new Map<string, number>();
  for (const v of vehicles ?? []) {
    vehicleCounts.set(v.customer_id, (vehicleCounts.get(v.customer_id) ?? 0) + 1);
  }

  const byCustomer = new Map<string, { count: number; lastService: string | null }>();
  for (const a of appointments ?? []) {
    const entry = byCustomer.get(a.customer_id) ?? { count: 0, lastService: null };
    entry.count += 1;
    if (a.status === "COMPLETED" && (!entry.lastService || a.appointment_date > entry.lastService)) entry.lastService = a.appointment_date;
    byCustomer.set(a.customer_id, entry);
  }

  return (users ?? []).map((u) => {
    const stats = byCustomer.get(u.id) ?? { count: 0, lastService: null };
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      created_at: u.created_at,
      is_active: u.is_active,
      activated: Boolean(u.password_hash),
      vehicleCount: vehicleCounts.get(u.id) ?? 0,
      appointmentCount: stats.count,
      lastServiceDate: stats.lastService,
      avatarUrl: u.avatar_path ? supabase.storage.from(CUSTOMER_AVATAR_BUCKET).getPublicUrl(u.avatar_path).data.publicUrl : null
    };
  });
});

export const getCustomerDetailAdmin = cache(async (id: string): Promise<CustomerDetail | null> => {
  const supabase = createServiceClient();

  const { data: user } = await supabase
    .from("users")
    .select("id, name, email, phone, created_at, is_active, avatar_path, password_hash")
    .eq("id", id)
    .eq("role", "customer")
    .maybeSingle();
  if (!user) return null;

  const [{ data: vehicles }, { data: appointments }, defs] = await Promise.all([
    supabase.from("vehicles").select("id, make, model, registration_number").eq("customer_id", id).is("deleted_at", null),
    supabase
      .from("appointments")
      .select("id, appointment_date, slot_key, status, vehicles(make, model), services(title)")
      .eq("customer_id", id)
      .order("appointment_date", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);

  let lastServiceDate: string | null = null;

  const appointmentSummaries: CustomerAppointmentSummary[] = (appointments ?? []).map((a) => {
    const vehicle = a.vehicles as unknown as { make: string; model: string } | null;
    const service = a.services as unknown as { title: string } | null;

    if (a.status === "COMPLETED" && (!lastServiceDate || a.appointment_date > lastServiceDate)) lastServiceDate = a.appointment_date;

    return {
      id: a.id,
      appointment_date: a.appointment_date,
      slot_key: a.slot_key,
      slot_label: resolveSlotLabel(defs, a.slot_key),
      status: a.status,
      service: service?.title ?? null,
      vehicle: vehicle ? `${vehicle.make} ${vehicle.model}` : null
    };
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    created_at: user.created_at,
    is_active: user.is_active,
    activated: Boolean(user.password_hash),
    vehicleCount: (vehicles ?? []).length,
    appointmentCount: appointmentSummaries.length,
    lastServiceDate,
    avatarUrl: user.avatar_path ? supabase.storage.from(CUSTOMER_AVATAR_BUCKET).getPublicUrl(user.avatar_path).data.publicUrl : null,
    vehicles: vehicles ?? [],
    appointments: appointmentSummaries
  };
});
