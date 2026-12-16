import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import { getAllSlotDefsAdmin, resolveSlotLabel, type SlotDef } from "@/lib/slots/dal";

export type TransactionRecord = {
  id: string;
  transaction_no: number;
  invoice_id: string;
  amount: number;
  payment_method: string;
  created_at: string;
  invoice: InvoiceRecord | null;
};

function normalizeRow(row: Record<string, unknown>, defs: SlotDef[]): TransactionRecord {
  const invoiceRow = row.invoices as {
    id: string;
    invoice_no: number;
    appointment_id: string;
    amount: number;
    gst_percent: number;
    status: string;
    created_at: string;
    users: InvoiceRecord["customer"];
    appointments: {
      appointment_date: string;
      slot_key: string;
      vehicles: InvoiceRecord["vehicle"];
      services: InvoiceRecord["service"];
    } | null;
    vehicle: InvoiceRecord["vehicle"];
    service: InvoiceRecord["service"];
    invoice_items: InvoiceRecord["items"] | null;
    notes: string | null;
  } | null;

  const invoice: InvoiceRecord | null = invoiceRow
    ? {
        id: invoiceRow.id,
        invoice_no: Number(invoiceRow.invoice_no),
        appointment_id: invoiceRow.appointment_id,
        amount: Number(invoiceRow.amount),
        gst_percent: Number(invoiceRow.gst_percent ?? 0),
        status: invoiceRow.status,
        doc_type: "INVOICE",
        converted_to_invoice_id: null,
        created_at: invoiceRow.created_at,
        customer: invoiceRow.users ?? null,
        appointment: invoiceRow.appointments
          ? {
              appointment_date: invoiceRow.appointments.appointment_date,
              slot_key: invoiceRow.appointments.slot_key,
              slot_label: resolveSlotLabel(defs, invoiceRow.appointments.slot_key)
            }
          : null,
        vehicle: invoiceRow.appointments?.vehicles ?? invoiceRow.vehicle ?? null,
        service: invoiceRow.appointments?.services ?? invoiceRow.service ?? null,
        items: (invoiceRow.invoice_items ?? []).map((i) => ({
          service_id: i.service_id,
          title: i.title,
          amount: Number(i.amount),
          quantity: Number(i.quantity ?? 1),
          discount_percent: Number(i.discount_percent ?? 0)
        })),
        notes: invoiceRow.notes ?? null
      }
    : null;

  return {
    id: row.id as string,
    transaction_no: Number(row.transaction_no),
    invoice_id: row.invoice_id as string,
    amount: Number(row.amount),
    payment_method: row.payment_method as string,
    created_at: row.created_at as string,
    invoice
  };
}

const SELECT =
  "id, transaction_no, invoice_id, amount, payment_method, created_at, invoices(id, invoice_no, appointment_id, amount, gst_percent, status, created_at, notes, users(name, phone, email), appointments(appointment_date, slot_key, vehicles(make, model, registration_number), services(title)), vehicle:vehicles(make, model, registration_number), service:services(title), invoice_items(service_id, title, amount, quantity, discount_percent))";

export const getAllTransactionsAdmin = cache(async (): Promise<TransactionRecord[]> => {
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([
    supabase.from("transactions").select(SELECT).order("created_at", { ascending: false }),
    getAllSlotDefsAdmin()
  ]);
  return (data ?? []).map((row) => normalizeRow(row, defs));
});

export const getTransactionByIdAdmin = cache(async (id: string): Promise<TransactionRecord | null> => {
  const supabase = createServiceClient();
  const [{ data }, defs] = await Promise.all([
    supabase.from("transactions").select(SELECT).eq("id", id).maybeSingle(),
    getAllSlotDefsAdmin()
  ]);
  return data ? normalizeRow(data, defs) : null;
});
