"use server";

import { verifySession } from "@/lib/auth/dal";
import { getMyAppointments } from "@/lib/appointments/dal";
import { getMyVehicles } from "@/lib/vehicles/dal";
import { getMyInvoices } from "@/lib/invoices/dal";
import { getAllSlotDefsAdmin, resolveSlotLabel } from "@/lib/slots/dal";

export type PortalSearchItem = { id: string; title: string; subtitle: string; href: string };
export type PortalSearchResult = { appointments: PortalSearchItem[]; vehicles: PortalSearchItem[]; invoices: PortalSearchItem[] };

const EMPTY_RESULT: PortalSearchResult = { appointments: [], vehicles: [], invoices: [] };
const MAX_PER_GROUP = 5;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export async function searchPortal(query: string): Promise<PortalSearchResult> {
  await verifySession();
  const q = query.trim().toLowerCase();
  if (q.length < 2) return EMPTY_RESULT;

  const [appointments, vehicles, invoices, slotDefs] = await Promise.all([
    getMyAppointments(),
    getMyVehicles(),
    getMyInvoices(),
    getAllSlotDefsAdmin()
  ]);

  const matchedAppointments: PortalSearchItem[] = appointments
    .filter(
      (a) =>
        (a.service?.title ?? "").toLowerCase().includes(q) ||
        (a.vehicle?.make ?? "").toLowerCase().includes(q) ||
        (a.vehicle?.model ?? "").toLowerCase().includes(q) ||
        a.status.toLowerCase().replace(/_/g, " ").includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((a) => ({
      id: a.id,
      title: a.service?.title ?? "Service",
      subtitle: `${formatDate(a.appointment_date)} · ${resolveSlotLabel(slotDefs, a.slot_key)}`,
      href: `/account/appointments?focus=${a.id}`
    }));

  const matchedVehicles: PortalSearchItem[] = vehicles
    .filter((v) => v.make.toLowerCase().includes(q) || v.model.toLowerCase().includes(q) || v.registration_number.toLowerCase().includes(q))
    .slice(0, MAX_PER_GROUP)
    .map((v) => ({
      id: v.id,
      title: `${v.make} ${v.model}`,
      subtitle: v.registration_number,
      href: "/account/vehicles"
    }));

  const matchedInvoices: PortalSearchItem[] = invoices
    .filter(
      (i) => `inv-${i.invoice_no}`.includes(q) || String(i.invoice_no).includes(q) || (i.service?.title ?? "").toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((i) => ({
      id: i.id,
      title: `INV-${i.invoice_no}`,
      subtitle: `${i.service?.title ?? "Service"} · $${i.amount.toFixed(2)}`,
      href: "/account/invoices"
    }));

  return { appointments: matchedAppointments, vehicles: matchedVehicles, invoices: matchedInvoices };
}
