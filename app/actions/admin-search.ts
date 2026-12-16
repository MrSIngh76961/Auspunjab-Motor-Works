"use server";

import { verifyAdmin, canAccessAdminSection } from "@/lib/auth/dal";
import { getAllAppointmentsAdmin } from "@/lib/appointments/dal";
import { getAllCustomersAdmin } from "@/lib/customers/dal";
import { getAllVehiclesAdmin } from "@/lib/vehicles/dal";
import { getAllInvoicesAdmin } from "@/lib/invoices/dal";
import { getAllOffersAdmin } from "@/lib/offers/dal";
import { getAllReviewsAdmin } from "@/lib/reviews/dal";
import { getAllServicesAdmin } from "@/lib/services/dal";

export type AdminSearchItem = { id: string; title: string; subtitle: string; href: string };
export type AdminSearchResult = {
  appointments: AdminSearchItem[];
  customers: AdminSearchItem[];
  vehicles: AdminSearchItem[];
  invoices: AdminSearchItem[];
  offers: AdminSearchItem[];
  reviews: AdminSearchItem[];
  services: AdminSearchItem[];
  settings: AdminSearchItem[];
};

const EMPTY_RESULT: AdminSearchResult = {
  appointments: [],
  customers: [],
  vehicles: [],
  invoices: [],
  offers: [],
  reviews: [],
  services: [],
  settings: []
};

const MAX_PER_GROUP = 5;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

const SETTINGS_ENTRIES: { key: string; label: string; description: string }[] = [
  { key: "profile", label: "Workshop Profile", description: "Business name, logo, and contact details" },
  { key: "hours", label: "Working Hours", description: "Controls which days and times are bookable" },
  { key: "appointments", label: "Appointment Settings", description: "Admin approval, time slots, reschedule flow" },
  { key: "notifications", label: "Notifications", description: "Customer and admin email + in-app alerts" }
];

export async function searchAdmin(query: string): Promise<AdminSearchResult> {
  await verifyAdmin();
  const q = query.trim().toLowerCase();
  if (q.length < 2) return EMPTY_RESULT;

  // A staff account without a given module's permission shouldn't be able to search it up
  // either -- otherwise the search box leaks the same data its own section correctly blocks.
  const [canAppointments, canCustomers, canVehicles, canInvoices, canOffers, canReviews, canServices, canSettings] = await Promise.all([
    canAccessAdminSection("appointments"),
    canAccessAdminSection("customers"),
    canAccessAdminSection("vehicles"),
    canAccessAdminSection("invoices"),
    canAccessAdminSection("offers"),
    canAccessAdminSection("reviews"),
    canAccessAdminSection("services"),
    canAccessAdminSection("settings")
  ]);

  const [appointments, customers, vehicles, invoices, offers, reviews, services] = await Promise.all([
    canAppointments ? getAllAppointmentsAdmin() : Promise.resolve([]),
    canCustomers ? getAllCustomersAdmin() : Promise.resolve([]),
    canVehicles ? getAllVehiclesAdmin() : Promise.resolve([]),
    canInvoices ? getAllInvoicesAdmin() : Promise.resolve([]),
    canOffers ? getAllOffersAdmin() : Promise.resolve([]),
    canReviews ? getAllReviewsAdmin() : Promise.resolve([]),
    canServices ? getAllServicesAdmin() : Promise.resolve([])
  ]);

  const matchedAppointments: AdminSearchItem[] = appointments
    .filter(
      (a) =>
        (a.customer?.name ?? "").toLowerCase().includes(q) ||
        (a.vehicle?.registration_number ?? "").toLowerCase().includes(q) ||
        (a.service?.title ?? "").toLowerCase().includes(q) ||
        a.status.toLowerCase().replace(/_/g, " ").includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((a) => ({
      id: a.id,
      title: `${a.customer?.name ?? "Customer"} · ${a.service?.title ?? "Service"}`,
      subtitle: `${formatDate(a.appointment_date)} · ${a.vehicle?.registration_number ?? ""}`,
      href: "/admin/appointments"
    }));

  const matchedCustomers: AdminSearchItem[] = customers
    .filter(
      (c) => c.name.toLowerCase().includes(q) || (c.email ?? "").toLowerCase().includes(q) || (c.phone ?? "").toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((c) => ({
      id: c.id,
      title: c.name,
      subtitle: c.email ?? c.phone ?? "",
      href: "/admin/customers"
    }));

  const matchedVehicles: AdminSearchItem[] = vehicles
    .filter(
      (v) =>
        v.make.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.registration_number.toLowerCase().includes(q) ||
        (v.owner?.name ?? "").toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((v) => ({
      id: v.id,
      title: `${v.make} ${v.model}`,
      subtitle: `${v.registration_number} · ${v.owner?.name ?? "Unknown owner"}`,
      href: "/admin/vehicles"
    }));

  const matchedInvoices: AdminSearchItem[] = invoices
    .filter(
      (i) =>
        `inv-${i.invoice_no}`.includes(q) ||
        String(i.invoice_no).includes(q) ||
        (i.customer?.name ?? "").toLowerCase().includes(q) ||
        (i.vehicle?.registration_number ?? "").toLowerCase().includes(q) ||
        (i.service?.title ?? "").toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((i) => ({
      id: i.id,
      title: `INV-${i.invoice_no}`,
      subtitle: `${i.customer?.name ?? "Customer"}${i.vehicle?.registration_number ? ` · ${i.vehicle.registration_number}` : ""} · $${i.amount.toFixed(2)}`,
      href: "/admin/invoices"
    }));

  const matchedOffers: AdminSearchItem[] = offers
    .filter(
      (o) => o.title.toLowerCase().includes(q) || (o.code ?? "").toLowerCase().includes(q) || o.discount_label.toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((o) => ({
      id: o.id,
      title: o.title,
      subtitle: `${o.discount_label} · ${o.displayStatus}`,
      href: "/admin/offers"
    }));

  const matchedReviews: AdminSearchItem[] = reviews
    .filter(
      (r) =>
        (r.customer?.name ?? "").toLowerCase().includes(q) ||
        r.review_text.toLowerCase().includes(q) ||
        (r.service?.title ?? "").toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((r) => ({
      id: r.id,
      title: r.customer?.name ?? "Customer",
      subtitle: `${r.service?.title ?? "Service"} · ${r.rating}★`,
      href: "/admin/reviews"
    }));

  const matchedServices: AdminSearchItem[] = services
    .filter((s) => s.title.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
    .slice(0, MAX_PER_GROUP)
    .map((s) => ({
      id: s.id,
      title: s.title,
      subtitle: `${s.category} · $${s.price_from}`,
      href: "/admin/services"
    }));

  const matchedSettings: AdminSearchItem[] = canSettings
    ? SETTINGS_ENTRIES.filter(
        (s) => s.label.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.key.toLowerCase().includes(q)
      ).map((s) => ({
        id: s.key,
        title: s.label,
        subtitle: s.description,
        href: "/admin/settings"
      }))
    : [];

  return {
    appointments: matchedAppointments,
    customers: matchedCustomers,
    vehicles: matchedVehicles,
    invoices: matchedInvoices,
    offers: matchedOffers,
    reviews: matchedReviews,
    services: matchedServices,
    settings: matchedSettings
  };
}
