import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import { verifySession } from "@/lib/auth/dal";
import { getAllSlotDefsAdmin, resolveSlotLabel, type SlotDef } from "@/lib/slots/dal";

export type InvoiceRecord = {
  id: string;
  invoice_no: number;
  appointment_id: string | null;
  amount: number;
  gst_percent: number;
  status: string;
  doc_type: "INVOICE" | "QUOTE";
  converted_to_invoice_id: string | null;
  created_at: string;
  customer: { name: string; phone: string | null; email: string | null } | null;
  appointment: { appointment_date: string; slot_key: string; slot_label: string } | null;
  vehicle: {
    make: string;
    model: string;
    registration_number: string;
    year?: number | null;
    fuel_type?: string;
    odometer_reading?: number | null;
  } | null;
  service: { title: string } | null;
  items: { service_id: string | null; title: string; amount: number; quantity: number; discount_percent: number }[];
  notes: string | null;
};

function normalizeRow(row: Record<string, unknown>, defs: SlotDef[]): InvoiceRecord {
  const appointment = row.appointments as {
    appointment_date: string;
    slot_key: string;
    vehicles: InvoiceRecord["vehicle"];
    services: InvoiceRecord["service"];
  } | null;
  const items =
    (row.invoice_items as
      | { service_id: string | null; title: string; amount: number; quantity: number; discount_percent: number }[]
      | null) ?? [];
  return {
    id: row.id as string,
    invoice_no: Number(row.invoice_no),
    appointment_id: (row.appointment_id as string | null) ?? null,
    amount: Number(row.amount),
    gst_percent: Number(row.gst_percent ?? 0),
    status: row.status as string,
    doc_type: (row.doc_type as "INVOICE" | "QUOTE" | undefined) ?? "INVOICE",
    converted_to_invoice_id: (row.converted_to_invoice_id as string | null) ?? null,
    created_at: row.created_at as string,
    customer: (row.users as InvoiceRecord["customer"]) ?? null,
    appointment: appointment
      ? {
          appointment_date: appointment.appointment_date,
          slot_key: appointment.slot_key,
          slot_label: resolveSlotLabel(defs, appointment.slot_key)
        }
      : null,
    // For a manual/walk-in invoice there is no appointment; the vehicle + service
    // are joined straight off the invoice row instead.
    vehicle: appointment?.vehicles ?? (row.vehicle as InvoiceRecord["vehicle"]) ?? null,
    service: appointment?.services ?? (row.service as InvoiceRecord["service"]) ?? null,
    items: items.map((i) => ({
      service_id: i.service_id,
      title: i.title,
      amount: Number(i.amount),
      quantity: Number(i.quantity ?? 1),
      discount_percent: Number(i.discount_percent ?? 0)
    })),
    notes: (row.notes as string | null) ?? null
  };
}

const SELECT =
  "id, invoice_no, appointment_id, amount, gst_percent, status, doc_type, converted_to_invoice_id, created_at, notes, users(name, phone, email), appointments(appointment_date, slot_key, vehicles(make, model, registration_number), services(title)), vehicle:vehicles(make, model, registration_number, year, fuel_type, odometer_reading), service:services(title), invoice_items(service_id, title, amount, quantity, discount_percent)";

export const getAllInvoicesAdmin = cache(async (): Promise<InvoiceRecord[]> => {
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([
    // invoice_no is assigned in true creation order and never changes; created_at is the
    // admin-editable invoice date and can be backdated, so it can't be trusted to put the
    // most-recently-created invoice on top.
    supabase.from("invoices").select(SELECT).order("invoice_no", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);
  return (data ?? []).map((row) => normalizeRow(row, defs));
});

export const getInvoiceByIdAdmin = cache(async (id: string): Promise<InvoiceRecord | null> => {
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([supabase.from("invoices").select(SELECT).eq("id", id).maybeSingle(), getAllSlotDefsAdmin()]);
  return data ? normalizeRow(data, defs) : null;
});

export const getMyInvoices = cache(async (): Promise<InvoiceRecord[]> => {
  const session = await verifySession();
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([
    supabase
      .from("invoices")
      .select(SELECT)
      .eq("customer_id", session.userId)
      .eq("doc_type", "INVOICE")
      .order("invoice_no", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);
  return (data ?? []).map((row) => normalizeRow(row, defs));
});

export const getMyInvoiceById = cache(async (id: string): Promise<InvoiceRecord | null> => {
  const session = await verifySession();
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([
    supabase.from("invoices").select(SELECT).eq("id", id).eq("customer_id", session.userId).eq("doc_type", "INVOICE").maybeSingle(),
    getAllSlotDefsAdmin()
  ]);
  return data ? normalizeRow(data, defs) : null;
});

export type OverdueInvoiceForReminder = {
  id: string;
  invoice_no: number;
  amount: number;
  created_at: string;
  customer_id: string;
  customer: { name: string; email: string | null } | null;
};

/**
 * Outstanding invoices that have been unpaid for at least `minDays` and haven't had a reminder
 * sent yet. `onlyInvoiceId` narrows to a single invoice -- used to dry-run/test the reminder
 * against one invoice without touching every other eligible one.
 */
export const getOverdueInvoicesForReminder = cache(async (minDays: number, onlyInvoiceId?: string): Promise<OverdueInvoiceForReminder[]> => {
  const supabase = createServiceClient();
  const cutoff = new Date(Date.now() - minDays * 24 * 60 * 60 * 1000).toISOString();
  let query = supabase
    .from("invoices")
    .select("id, invoice_no, amount, created_at, customer_id, users(name, email)")
    .eq("status", "OUTSTANDING")
    .eq("doc_type", "INVOICE")
    .or(`reminder_sent_at.lte.${cutoff},and(reminder_sent_at.is.null,created_at.lte.${cutoff})`);
  if (onlyInvoiceId) query = query.eq("id", onlyInvoiceId);
  const { data } = await query;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    invoice_no: Number(row.invoice_no),
    amount: Number(row.amount),
    created_at: row.created_at as string,
    customer_id: row.customer_id as string,
    customer: (row.users as unknown as OverdueInvoiceForReminder["customer"]) ?? null
  }));
});

export type UninvoicedAppointment = {
  id: string;
  appointment_date: string;
  slot_key: string;
  slot_label: string;
  customer: { name: string } | null;
  vehicle: { make: string; model: string; registration_number: string } | null;
  service: { title: string } | null;
};

export const getCompletedAppointmentsWithoutInvoice = cache(async (): Promise<UninvoicedAppointment[]> => {
  const supabase = createServiceClient();
  const [{ data: appointments }, { data: invoiced }, defs] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, appointment_date, slot_key, users(name), vehicles(make, model, registration_number), services(title)")
      .eq("status", "COMPLETED")
      .order("appointment_date", { ascending: false }),
    supabase.from("invoices").select("appointment_id"),
    getAllSlotDefsAdmin()
  ]);

  const invoicedIds = new Set((invoiced ?? []).map((i) => i.appointment_id as string));

  return (appointments ?? [])
    .filter((a) => !invoicedIds.has(a.id as string))
    .map((a) => ({
      id: a.id as string,
      appointment_date: a.appointment_date as string,
      slot_key: a.slot_key as string,
      slot_label: resolveSlotLabel(defs, a.slot_key as string),
      customer: (a.users as unknown as UninvoicedAppointment["customer"]) ?? null,
      vehicle: (a.vehicles as unknown as UninvoicedAppointment["vehicle"]) ?? null,
      service: (a.services as unknown as UninvoicedAppointment["service"]) ?? null
    }));
});
