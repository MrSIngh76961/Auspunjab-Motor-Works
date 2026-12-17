"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { Calendar, Car, Download, Eye, Loader2, Mail, MailX, Pencil, Phone, Plus, Printer, Trash2, User, Wrench, X } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { InvoiceViewModal } from "@/components/admin/invoice-view-modal";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import {
  convertQuoteToInvoice,
  createInvoiceForAppointment,
  createManualInvoice,
  deleteInvoice,
  getCustomerServiceCount,
  getCustomerVehicles,
  lookupCustomerByEmail,
  lookupVehicleByRego,
  markInvoicePaid,
  searchCustomersByEmail,
  searchVehiclesByRego,
  sendInvoiceEmail,
  updateManualInvoice
} from "@/app/actions/invoices-admin";
import type {
  CustomerSuggestion,
  CustomerVehicle,
  VehicleSuggestion
} from "@/app/actions/invoices-admin";
import type { InvoiceRecord, UninvoicedAppointment } from "@/lib/invoices/dal";
import type { ServiceOption } from "@/lib/services/dal";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

const TABS = ["All", "Outstanding", "Paid", "Quotations"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";

const PAYMENT_METHODS = ["Cash", "EFTPOS", "Card", "Bank Transfer", "Other"];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function invoiceNumber(n: number, docType: string = "INVOICE") {
  return `${docType === "QUOTE" ? "QUO" : "INV"}-${n}`;
}

function invoiceStatusValue(i: InvoiceRecord) {
  if (i.doc_type === "QUOTE") return i.converted_to_invoice_id ? "Converted" : "Quotation";
  return i.status;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

const LOYALTY_MILESTONE_EVERY = 5;

function matchesTab(tab: Tab, invoice: InvoiceRecord) {
  if (invoice.doc_type === "QUOTE") return tab === "Quotations";
  if (tab === "Quotations") return false;
  if (tab === "All") return true;
  return tab === "Outstanding" ? invoice.status === "OUTSTANDING" : invoice.status === "PAID";
}

export function InvoicesManager({
  title,
  description,
  navTitle,
  invoices,
  uninvoicedAppointments,
  serviceOptions
}: {
  title: string;
  description: string;
  navTitle: string;
  invoices: InvoiceRecord[];
  uninvoicedAppointments: UninvoicedAppointment[];
  serviceOptions: ServiceOption[];
}) {
  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [viewing, setViewing] = useState<InvoiceRecord | null>(null);
  const [printing, setPrinting] = useState<InvoiceRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [emailingId, setEmailingId] = useState<string | null>(null);
  const [emailFeedback, setEmailFeedback] = useState<{ id: string; message: string; error?: boolean } | null>(null);

  const currentUser = useCurrentUser();
  const canCreate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "create");
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "update");
  const canDelete = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "delete");
  const canDownload = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "download");
  const canEmail = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "email");

  function emailInvoice(invoice: InvoiceRecord) {
    setEmailingId(invoice.id);
    setEmailFeedback(null);
    const fd = new FormData();
    fd.set("invoiceId", invoice.id);
    startTransition(async () => {
      const result = await sendInvoiceEmail(undefined, fd);
      setEmailingId(null);
      setEmailFeedback({ id: invoice.id, message: result?.error ?? "Invoice emailed.", error: Boolean(result?.error) });
      setTimeout(() => setEmailFeedback((f) => (f?.id === invoice.id ? null : f)), 4000);
    });
  }

  const q = search.trim().toLowerCase();

  function matchesSearch(i: InvoiceRecord) {
    if (q === "") return true;
    return (
      invoiceNumber(i.invoice_no, i.doc_type).toLowerCase().includes(q) ||
      String(i.invoice_no).includes(q) ||
      (i.vehicle?.registration_number ?? "").toLowerCase().includes(q) ||
      (i.customer?.name ?? "").toLowerCase().includes(q)
    );
  }

  function matchesPeriod(i: InvoiceRecord) {
    const day = i.created_at.slice(0, 10);
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  }

  const dateRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const filtersActive = q !== "" || dateFrom !== "" || dateTo !== "";

  const counts = Object.fromEntries(TABS.map((t) => [t, invoices.filter((i) => matchesTab(t, i)).length])) as Record<Tab, number>;
  const filtered = invoices.filter((i) => matchesTab(tab, i) && matchesSearch(i) && matchesPeriod(i));

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  return (
    <>
      <SectionTitle
        eyebrow={navTitle}
        title={title}
        action={
          canCreate ? (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#17342b]"
            >
              <Plus size={17} /> Create Invoice
            </button>
          ) : undefined
        }
      />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <label className="flex-1 text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          Search
          <input
            placeholder="Invoice no. or rego"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full min-w-56 rounded-xl border border-[#d7e2d8] bg-white px-4 text-base font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        <label className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          Select period — from
          <input
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#d7e2d8] bg-white px-4 text-sm font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        <label className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          To
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#d7e2d8] bg-white px-4 text-sm font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-12 rounded-xl border border-[#d7e2d8] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000]"
          >
            Clear
          </button>
        )}
      </div>
      {dateRangeInvalid && (
        <p className="mb-4 -mt-1 text-xs font-semibold text-red-600">&ldquo;From&rdquo; date must be on or before the &ldquo;To&rdquo; date.</p>
      )}

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === t ? "bg-[#193b2e] text-[var(--gold)]" : "bg-white text-[#62766b] hover:bg-[rgba(255,112,0,0.1)]"}`}
          >
            {t}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-black ${tab === t ? "bg-[var(--gold)]/20 text-[var(--gold)]" : "bg-[#e2ebe3] text-[#62766b]"}`}
            >
              {counts[t]}
            </span>
          </button>
        ))}
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left">
            <thead className="bg-[#f7faf6] text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4 whitespace-nowrap">Invoice</th>
                <th className="px-4 py-4 whitespace-nowrap">Customer</th>
                <th className="px-4 py-4 whitespace-nowrap">Rego</th>
                <th className="w-full px-4 py-4">Service</th>
                <th className="px-4 py-4 whitespace-nowrap">Date</th>
                <th className="px-4 py-4 text-right">Amount</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No invoices in this view.
                  </td>
                </tr>
              ) : (
                paged.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 font-bold whitespace-nowrap">{invoiceNumber(invoice.invoice_no, invoice.doc_type)}</td>
                    <td className="px-4 py-5 text-sm whitespace-nowrap">
                      <span className="font-medium text-[#17342b]">{invoice.customer?.name ?? "—"}</span>
                      {invoice.customer?.phone ? (
                        <a
                          href={`tel:${invoice.customer.phone}`}
                          className="mt-0.5 flex items-center gap-1 text-xs text-[#65776c] hover:text-[#ff7000]"
                        >
                          <Phone size={11} /> {invoice.customer.phone}
                        </a>
                      ) : null}
                    </td>
                    <td className="px-4 py-5 text-sm font-medium tracking-wide whitespace-nowrap text-[#385549]">
                      {invoice.vehicle?.registration_number ?? "—"}
                    </td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">
                      {invoice.items.length > 1
                        ? `${invoice.items[0].title} +${invoice.items.length - 1} more`
                        : (invoice.items[0]?.title ?? invoice.service?.title ?? "—")}
                    </td>
                    <td className="px-4 py-5 text-sm whitespace-nowrap text-[#65776c]">{formatDate(invoice.created_at)}</td>
                    <td className="px-4 py-5 text-right font-black">${invoice.amount.toFixed(2)}</td>
                    <td className="px-4 py-5">
                      <Status value={invoiceStatusValue(invoice)} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(invoice)}
                          title="View"
                          aria-label="View"
                          className="rounded-lg p-2 text-[#356051] hover:bg-[#eaf2eb]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrinting(invoice)}
                          title="Print"
                          aria-label="Print"
                          className="rounded-lg p-2 text-[#356051] hover:bg-[#eaf2eb]"
                        >
                          <Printer size={17} />
                        </button>
                        {canDownload ? (
                          <a
                            href={`/admin/invoices/${invoice.id}/pdf`}
                            title="Download"
                            aria-label="Download"
                            className="rounded-lg p-2 text-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]"
                          >
                            <Download size={17} />
                          </a>
                        ) : null}
                        {canEmail && (
                          <div className="relative">
                            {invoice.customer?.email ? (
                              <button
                                type="button"
                                onClick={() => emailInvoice(invoice)}
                                disabled={emailingId === invoice.id}
                                title={emailingId === invoice.id ? "Sending..." : "Email invoice"}
                                aria-label="Email invoice"
                                className="rounded-lg p-2 text-[#356051] hover:bg-[#eaf2eb] disabled:opacity-60"
                              >
                                {emailingId === invoice.id ? <Loader2 size={17} className="animate-spin" /> : <Mail size={17} />}
                              </button>
                            ) : (
                              <span
                                title="No email on file for this customer"
                                aria-label="No email on file for this customer"
                                className="inline-flex cursor-not-allowed rounded-lg p-2 text-[#c3ccc5]"
                              >
                                <MailX size={17} />
                              </span>
                            )}
                            {emailFeedback?.id === invoice.id && (
                              <div
                                role="status"
                                className={`absolute top-full right-0 z-10 mt-1 w-max max-w-56 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-lg ${
                                  emailFeedback.error ? "bg-red-50 text-red-600" : "bg-[#eafaf0] text-[#2f8a55]"
                                }`}
                              >
                                {emailFeedback.message}
                              </div>
                            )}
                          </div>
                        )}
                        {(canUpdate || canDelete) && (
                          <button onClick={() => setSelected(invoice)} className="ml-1 text-xs font-bold text-[#ff7000]">
                            Manage
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>

      {selected && (
        <InvoiceDetailModal
          invoice={selected}
          serviceOptions={serviceOptions}
          onClose={() => setSelected(null)}
          canCreate={canCreate}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      )}
      {creating && (
        <CreateInvoiceModal
          appointments={uninvoicedAppointments}
          serviceOptions={serviceOptions}
          onClose={() => setCreating(false)}
        />
      )}
      {viewing && <InvoiceViewModal invoice={viewing} onClose={() => setViewing(null)} />}
      {printing && <InvoiceViewModal invoice={printing} onClose={() => setPrinting(null)} silent />}
    </>
  );
}

function CreateInvoiceModal({
  appointments,
  serviceOptions,
  onClose
}: {
  appointments: UninvoicedAppointment[];
  serviceOptions: ServiceOption[];
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"appointment" | "manual">("manual");

  const tabClass = (active: boolean) =>
    `flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
      active ? "bg-[#193b2e] text-[var(--gold)]" : "border border-[#d8e3d9] bg-white text-[#62766b] hover:bg-[#f5f8f3]"
    }`;

  return (
    <Modal open onClose={onClose} title="Create invoice" maxWidth="max-w-2xl">
      <div className="space-y-5">
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode("manual")} className={tabClass(mode === "manual")}>
            Manual / walk-in
          </button>
          <button type="button" onClick={() => setMode("appointment")} className={tabClass(mode === "appointment")}>
            From appointment
          </button>
        </div>
        {mode === "appointment" ? (
          <AppointmentInvoiceForm appointments={appointments} onClose={onClose} />
        ) : (
          <ManualInvoiceForm serviceOptions={serviceOptions} onClose={onClose} />
        )}
      </div>
    </Modal>
  );
}

function AppointmentInvoiceForm({ appointments, onClose }: { appointments: UninvoicedAppointment[]; onClose: () => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const selectedAppointment = appointments.find((a) => a.id === selectedId) ?? null;

  function submit() {
    if (!selectedId || !amount || Number(amount) <= 0) return;
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", selectedId);
    fd.set("amount", amount);
    startTransition(async () => {
      const result = await createInvoiceForAppointment(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  return (
    <>
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">Invoice created.</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : selectedAppointment ? (
        <div className="space-y-5">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <p className="flex items-center gap-2 font-bold text-[#193229]">
              <User size={15} /> {selectedAppointment.customer?.name ?? "Unknown"}
            </p>
            {selectedAppointment.vehicle && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Car size={13} /> {selectedAppointment.vehicle.make} {selectedAppointment.vehicle.model} &middot;{" "}
                {selectedAppointment.vehicle.registration_number}
              </p>
            )}
            {selectedAppointment.service && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Wrench size={13} /> {selectedAppointment.service.title}
              </p>
            )}
            <p className="mt-1 flex items-center gap-2 text-[#65756c]">
              <Calendar size={13} /> {formatDate(selectedAppointment.appointment_date)} ({selectedAppointment.slot_label})
            </p>
          </div>

          <label className="block text-sm font-bold">
            Amount <span className="text-red-600">*</span>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-[#65756c]">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="0.00"
                className="no-spinner w-full rounded-xl border border-[#d8e3d9] bg-white py-3 pr-4 pl-8 text-sm outline-none focus:border-[#ff7000]"
              />
            </div>
          </label>

          <div className="flex gap-3">
            <button
              onClick={() => setSelectedId(null)}
              disabled={pending}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60"
            >
              Back
            </button>
            <button onClick={submit} disabled={pending || !amount || Number(amount) <= 0} className={`${buttonClass} flex-1`}>
              {pending ? "Creating..." : "Create invoice"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.length === 0 ? (
            <p className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-6 text-center text-sm text-[#65756c]">
              Every completed appointment already has an invoice.
            </p>
          ) : (
            <>
              <p className="text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Choose a completed appointment</p>
              <div className="max-h-96 space-y-2 overflow-y-auto">
                {appointments.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    className="block w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-left text-sm transition hover:border-[#ff7000]"
                  >
                    <p className="font-bold text-[#193229]">
                      {a.customer?.name ?? "Unknown"} &middot; {a.service?.title ?? "No service"}
                    </p>
                    <p className="mt-1 text-xs text-[#65756c]">
                      {a.vehicle ? `${a.vehicle.make} ${a.vehicle.model} · ${a.vehicle.registration_number}` : "No vehicle"} &middot;{" "}
                      {formatDate(a.appointment_date)} ({a.slot_label})
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]";

type ServiceLineItem = {
  key: number;
  serviceId: string;
  customTitle: string;
  isCustom: boolean;
  quantity: string;
  amount: string;
  discountPercent: string;
};

function blankServiceLine(key: number): ServiceLineItem {
  return { key, serviceId: "", customTitle: "", isCustom: false, quantity: "1", amount: "", discountPercent: "" };
}

/** The amount actually billed for a line: unit price × quantity, after its discount. */
function lineBilledAmount(i: ServiceLineItem): number {
  const amount = Number(i.amount) || 0;
  const quantity = Number(i.quantity) || 1;
  const discount = Number(i.discountPercent) || 0;
  return Math.round(amount * quantity * (1 - discount / 100) * 100) / 100;
}

const MANUAL_INVOICE_DRAFT_KEY = "admin-manual-invoice-draft";

type ManualInvoiceDraft = {
  email: string;
  name: string;
  phone: string;
  rego: string;
  make: string;
  model: string;
  year: string;
  fuelType: string;
  odometer: string;
  notes: string;
  invoiceDate: string;
  docType: "INVOICE" | "QUOTE";
  gstEnabled: boolean;
  gstPercent: string;
  items: ServiceLineItem[];
};

/** Keeps an in-progress "Create invoice" form alive across an accidental refresh or tab close — only cleared once the invoice is actually created. */
function loadManualInvoiceDraft(): Partial<ManualInvoiceDraft> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MANUAL_INVOICE_DRAFT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveManualInvoiceDraft(draft: ManualInvoiceDraft) {
  try {
    window.localStorage.setItem(MANUAL_INVOICE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage unavailable (private mode, quota) — the draft just won't survive a refresh.
  }
}

function clearManualInvoiceDraft() {
  try {
    window.localStorage.removeItem(MANUAL_INVOICE_DRAFT_KEY);
  } catch {
    // Nothing to clean up if storage was never available.
  }
}

function useServiceLines(initial: ServiceLineItem[]) {
  const [items, setItems] = useState<ServiceLineItem[]>(initial);
  const nextKey = useRef(initial.length);

  function addItem() {
    setItems((prev) => [...prev, blankServiceLine(nextKey.current++)]);
  }
  function removeItem(key: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.key !== key) : prev));
  }
  function updateItem(key: number, patch: Partial<ServiceLineItem>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }
  function reset() {
    nextKey.current = 1;
    setItems([blankServiceLine(0)]);
  }

  const subtotal = items.reduce((sum, i) => sum + (Number(i.amount) || 0) * (Number(i.quantity) || 1), 0);
  const total = items.reduce((sum, i) => sum + lineBilledAmount(i), 0);
  const discountTotal = Math.round((subtotal - total) * 100) / 100;
  const isValid = items.every((i) => {
    if (i.isCustom ? i.customTitle.trim().length === 0 : !i.serviceId) return false;
    if (!(Number(i.amount) > 0)) return false;
    if (i.quantity.trim() !== "" && !(Number(i.quantity) > 0)) return false;
    if ((i.discountPercent ?? "").trim() === "") return true;
    const discount = Number(i.discountPercent);
    return Number.isFinite(discount) && discount >= 0 && discount <= 100;
  });
  function payload() {
    return items.map((i) => ({
      serviceId: i.isCustom ? null : i.serviceId || null,
      customTitle: i.isCustom ? i.customTitle.trim() : undefined,
      amount: Number(i.amount),
      quantity: Number(i.quantity) || 1,
      discountPercent: Number(i.discountPercent) || 0
    }));
  }

  return { items, addItem, removeItem, updateItem, reset, subtotal, discountTotal, total, isValid, payload };
}

function ServiceLineRows({
  items,
  serviceOptions,
  updateItem,
  removeItem,
  addItem
}: {
  items: ServiceLineItem[];
  serviceOptions: ServiceOption[];
  updateItem: (key: number, patch: Partial<ServiceLineItem>) => void;
  removeItem: (key: number) => void;
  addItem: () => void;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={item.key}>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <p className="text-sm font-bold">
                {i === 0 && (
                  <>
                    Service <span className="text-red-600">*</span>
                  </>
                )}
              </p>
              {item.isCustom ? (
                <input
                  value={item.customTitle}
                  onChange={(e) => updateItem(item.key, { customTitle: e.target.value })}
                  placeholder="e.g. Wheel bearing replacement"
                  className={inputClass}
                />
              ) : (
                <select
                  value={item.serviceId}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") updateItem(item.key, { isCustom: true, serviceId: "", customTitle: "" });
                    else updateItem(item.key, { serviceId: e.target.value });
                  }}
                  className={inputClass}
                >
                  <option value="">Choose a service</option>
                  <option value="__custom__" style={{ color: "#ff7000", fontWeight: 700 }}>
                    + Custom (type your own)
                  </option>
                  {serviceOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <label className="w-16 text-sm font-bold">
              {i === 0 && "Qty"}
              <input
                type="number"
                min="1"
                step="1"
                value={item.quantity}
                onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="1"
                className="no-spinner mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white py-3 px-2 text-center text-sm outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="w-28 text-sm font-bold">
              {i === 0 && (
                <>
                  Amount <span className="text-red-600">*</span>
                </>
              )}
              <div className="relative mt-2">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-[#65756c]">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.amount}
                  onChange={(e) => updateItem(item.key, { amount: e.target.value })}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="0.00"
                  className="no-spinner w-full rounded-xl border border-[#d8e3d9] bg-white py-3 pr-3 pl-7 text-sm outline-none focus:border-[#ff7000]"
                />
              </div>
            </label>
            <label className="w-20 text-sm font-bold">
              {i === 0 && "Disc."}
              <div className="relative mt-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={item.discountPercent}
                  onChange={(e) => updateItem(item.key, { discountPercent: e.target.value })}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="0"
                  className="no-spinner w-full rounded-xl border border-[#d8e3d9] bg-white py-3 pr-6 pl-3 text-sm outline-none focus:border-[#ff7000]"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-bold text-[#65756c]">%</span>
              </div>
            </label>
            <button
              type="button"
              onClick={() => removeItem(item.key)}
              disabled={items.length === 1}
              aria-label="Remove service"
              className="mb-0.5 rounded-lg border border-[#d8e3d9] bg-white p-3 text-[#65756c] transition hover:border-[#ff7000] hover:text-[#ff7000] disabled:opacity-40"
            >
              <X size={15} />
            </button>
          </div>
          {Number(item.amount) > 0 && (Number(item.quantity) > 1 || Number(item.discountPercent) > 0) && (
            <p className="mt-1.5 text-xs font-semibold text-[#65756c]">
              {Number(item.quantity) > 1 && `${item.quantity} × $${Number(item.amount).toFixed(2)}`}
              {Number(item.quantity) > 1 && Number(item.discountPercent) > 0 && ", "}
              {Number(item.discountPercent) > 0 && `${item.discountPercent}% off`}
              {" = "}
              <span className="text-[#193229]">${lineBilledAmount(item).toFixed(2)}</span>
            </p>
          )}
          {item.isCustom && (
            <button
              type="button"
              onClick={() => updateItem(item.key, { isCustom: false, customTitle: "" })}
              className="mt-1.5 text-xs font-semibold text-[#65756c] underline hover:text-[#ff7000]"
            >
              Choose from list instead
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff7000]">
        <Plus size={14} /> Add another service
      </button>
    </div>
  );
}

function ManualInvoiceForm({ serviceOptions, onClose }: { serviceOptions: ServiceOption[]; onClose: () => void }) {
  const [draft] = useState(loadManualInvoiceDraft);
  const [email, setEmail] = useState(draft.email ?? "");
  const [name, setName] = useState(draft.name ?? "");
  const [phone, setPhone] = useState(draft.phone ?? "");
  const [rego, setRego] = useState(draft.rego ?? "");
  const [make, setMake] = useState(draft.make ?? "");
  const [model, setModel] = useState(draft.model ?? "");
  const [year, setYear] = useState(draft.year ?? "");
  const [fuelType, setFuelType] = useState(draft.fuelType ?? "Petrol");
  const [odometer, setOdometer] = useState(draft.odometer ?? "");
  const [notes, setNotes] = useState(draft.notes ?? "");
  const [invoiceDate, setInvoiceDate] = useState(() => draft.invoiceDate ?? todayInMelbourne());
  const [docType, setDocType] = useState<"INVOICE" | "QUOTE">(draft.docType ?? "INVOICE");
  const [gstEnabled, setGstEnabled] = useState(draft.gstEnabled ?? false);
  const [gstPercent, setGstPercent] = useState(draft.gstPercent ?? "10");
  const isQuote = docType === "QUOTE";
  const {
    items,
    addItem,
    removeItem,
    updateItem,
    reset: resetItems,
    subtotal,
    discountTotal,
    total: postDiscountTotal,
    isValid: itemsValid,
    payload
  } = useServiceLines(
    draft.items && draft.items.length > 0
      ? draft.items.map((item) => ({ ...item, discountPercent: item.discountPercent ?? "" }))
      : [blankServiceLine(0)]
  );

  const [customerHint, setCustomerHint] = useState<string | null>(null);
  const [vehicleHint, setVehicleHint] = useState<string | null>(null);
  const [vehicleOnFile, setVehicleOnFile] = useState(false);

  const [emailSuggestions, setEmailSuggestions] = useState<CustomerSuggestion[]>([]);
  const [showEmailSuggestions, setShowEmailSuggestions] = useState(false);
  const [vehicleSuggestions, setVehicleSuggestions] = useState<VehicleSuggestion[]>([]);
  const [showVehicleSuggestions, setShowVehicleSuggestions] = useState(false);
  const [vehiclePicker, setVehiclePicker] = useState<CustomerVehicle[]>([]);
  const emailSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const regoSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const [serviceCount, setServiceCount] = useState<number | null>(null);
  const [restoringHints, setRestoringHints] = useState(false);

  async function loadServiceCount(customerId: string | null) {
    if (!customerId) {
      setServiceCount(null);
      return;
    }
    setServiceCount(await getCustomerServiceCount(customerId));
  }

  const gstAmount = gstEnabled && !isQuote ? Math.round(postDiscountTotal * ((Number(gstPercent) || 0) / 100) * 100) / 100 : 0;
  const grandTotal = Math.round((postDiscountTotal + gstAmount) * 100) / 100;

  useEffect(() => {
    if (done) return;
    saveManualInvoiceDraft({
      email,
      name,
      phone,
      rego,
      make,
      model,
      year,
      fuelType,
      odometer,
      notes,
      invoiceDate,
      docType,
      gstEnabled,
      gstPercent,
      items
    });
  }, [email, name, phone, rego, make, model, year, fuelType, odometer, notes, invoiceDate, docType, gstEnabled, gstPercent, items, done]);

  useEffect(() => {
    // The persisted draft only stores raw field values — the derived hints (customer/vehicle lookup
    // notes, loyalty count) aren't saved, so a restored draft loses them until refreshed here once.
    if (!draft.email && !draft.rego) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kicking off a one-time async restore on mount, not a render loop
    setRestoringHints(true);
    Promise.all([draft.email ? onEmailBlur() : null, draft.rego ? onRegoBlur() : null]).finally(() => setRestoringHints(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount against the draft captured at mount
  }, []);

  async function onEmailBlur() {
    setCustomerHint(null);
    if (!email.trim()) return;
    const res = await lookupCustomerByEmail(email);
    if (!res.found) {
      setServiceCount(null);
      return;
    }
    if (res.isAdmin) {
      setCustomerHint("This email belongs to an admin and can't be invoiced.");
      return;
    }
    setName(res.name);
    setPhone(res.phone ?? "");
    setCustomerHint("Existing customer — details filled in.");
    loadServiceCount(res.id);
  }

  async function onRegoBlur() {
    setVehicleHint(null);
    setVehicleOnFile(false);
    if (!rego.trim()) return;
    const res = await lookupVehicleByRego(rego);
    if (!res.found) {
      setVehicleHint("New vehicle — enter its details below.");
      return;
    }
    setMake(res.make);
    setModel(res.model);
    setYear(res.year === null ? "" : String(res.year));
    setFuelType(res.fuel_type);
    setOdometer(res.odometer_reading === null ? "" : String(res.odometer_reading));
    setVehicleOnFile(true);
    setVehicleHint(`On file — owner: ${res.ownerName}${res.ownerEmail ? ` (${res.ownerEmail})` : ""}`);
    loadServiceCount(res.ownerId);
  }

  function onEmailChange(value: string) {
    setEmail(value);
    setCustomerHint(null);
    setServiceCount(null);
    setVehiclePicker([]);
    if (emailSearchTimer.current) clearTimeout(emailSearchTimer.current);
    if (value.trim().length < 2) {
      setEmailSuggestions([]);
      setShowEmailSuggestions(false);
      return;
    }
    emailSearchTimer.current = setTimeout(async () => {
      const results = await searchCustomersByEmail(value);
      setEmailSuggestions(results);
      setShowEmailSuggestions(results.length > 0);
    }, 250);
  }

  function fillVehicleFields(v: {
    registration_number: string;
    make: string;
    model: string;
    year: number | null;
    fuel_type: string;
    odometer_reading: number | null;
  }) {
    setRego(v.registration_number);
    setMake(v.make);
    setModel(v.model);
    setYear(v.year === null ? "" : String(v.year));
    setFuelType(v.fuel_type);
    setOdometer(v.odometer_reading === null ? "" : String(v.odometer_reading));
    setVehicleOnFile(true);
    setVehicleSuggestions([]);
    setShowVehicleSuggestions(false);
    setVehiclePicker([]);
  }

  async function selectCustomer(c: CustomerSuggestion) {
    setEmail(c.email);
    setName(c.name);
    setPhone(c.phone ?? "");
    setCustomerHint("Existing customer — details filled in.");
    setShowEmailSuggestions(false);
    setEmailSuggestions([]);
    loadServiceCount(c.id);

    const vehicles = await getCustomerVehicles(c.id);
    if (vehicles.length === 1) {
      fillVehicleFields(vehicles[0]);
      setVehicleHint(`On file — owner: ${c.name}${c.email ? ` (${c.email})` : ""}`);
    } else if (vehicles.length > 1) {
      setVehiclePicker(vehicles);
      setVehicleOnFile(false);
      setVehicleHint(null);
      setRego("");
    }
  }

  function onRegoChange(value: string) {
    const upper = value.toUpperCase();
    setRego(upper);
    setVehicleHint(null);
    setVehicleOnFile(false);
    if (regoSearchTimer.current) clearTimeout(regoSearchTimer.current);
    if (upper.trim().length < 2) {
      setVehicleSuggestions([]);
      setShowVehicleSuggestions(false);
      return;
    }
    regoSearchTimer.current = setTimeout(async () => {
      const results = await searchVehiclesByRego(upper);
      setVehicleSuggestions(results);
      setShowVehicleSuggestions(results.length > 0);
    }, 250);
  }

  function selectVehicle(v: VehicleSuggestion) {
    // A rego uniquely identifies one vehicle and owner, so it overrules whatever customer was picked (or typed) first.
    const hadDifferentCustomer = email.trim() !== "" && email.trim().toLowerCase() !== (v.ownerEmail ?? "").toLowerCase();
    fillVehicleFields(v);
    setEmail(v.ownerEmail ?? "");
    setName(v.ownerName);
    setPhone(v.ownerPhone ?? "");
    setCustomerHint(
      hadDifferentCustomer
        ? `Customer details updated to match this vehicle's owner — ${v.ownerName}.`
        : `Existing customer — details filled in.`
    );
    setVehicleHint(`On file — owner: ${v.ownerName}${v.ownerEmail ? ` (${v.ownerEmail})` : ""}`);
    loadServiceCount(v.ownerId || null);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("email", email);
    fd.set("name", name);
    fd.set("phone", phone);
    fd.set("registrationNumber", rego);
    fd.set("make", make);
    fd.set("model", model);
    fd.set("year", year);
    fd.set("fuelType", fuelType);
    fd.set("odometerReading", odometer);
    fd.set("notes", notes);
    fd.set("invoiceDate", invoiceDate);
    fd.set("docType", docType);
    fd.set("gstEnabled", String(gstEnabled));
    fd.set("gstPercent", gstPercent);
    fd.set("items", JSON.stringify(payload()));
    startTransition(async () => {
      const result = await createManualInvoice(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else {
        clearManualInvoiceDraft();
        setDone(1);
      }
    });
  }

  if (done) {
    return (
      <div className="space-y-5">
        <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
          {isQuote
            ? "Quotation created. Convert it to an invoice from Manage once the customer accepts."
            : "Invoice created. It's outstanding — use Manage to record payment."}
        </p>
        <button onClick={onClose} className={`${buttonClass} w-full`}>
          Done
        </button>
      </div>
    );
  }

  const gstValid = !gstEnabled || (Number(gstPercent) >= 0 && Number(gstPercent) <= 100 && gstPercent.trim() !== "");

  const canSubmit =
    name.trim() &&
    phone.trim() &&
    rego.trim() &&
    odometer.trim() !== "" &&
    Number(odometer) >= 0 &&
    itemsValid &&
    gstValid &&
    !pending;

  function clearForm() {
    setEmail("");
    setName("");
    setPhone("");
    setRego("");
    setMake("");
    setModel("");
    setYear("");
    setFuelType("Petrol");
    setOdometer("");
    setNotes("");
    setInvoiceDate(todayInMelbourne());
    setDocType("INVOICE");
    setGstEnabled(false);
    setGstPercent("10");
    setCustomerHint(null);
    setVehicleHint(null);
    setVehicleOnFile(false);
    setError(null);
    setServiceCount(null);
    resetItems();
    clearManualInvoiceDraft();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setDocType("INVOICE")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            !isQuote ? "bg-[#193b2e] text-[var(--gold)]" : "border border-[#d8e3d9] bg-white text-[#62766b] hover:bg-[#f5f8f3]"
          }`}
        >
          Tax Invoice
        </button>
        <button
          type="button"
          onClick={() => setDocType("QUOTE")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            isQuote ? "bg-[#193b2e] text-[var(--gold)]" : "border border-[#d8e3d9] bg-white text-[#62766b] hover:bg-[#f5f8f3]"
          }`}
        >
          Quotation
        </button>
      </div>
      {isQuote && (
        <p className="-mt-2 rounded-lg border border-[#d8e3d9] bg-[#f5f8f3] px-3 py-2 text-xs font-semibold text-[#65756c]">
          Quotations are an estimate only — no GST is added, and it won&rsquo;t count toward Outstanding or Revenue until converted to
          an invoice.
        </p>
      )}
      <p className="flex items-center gap-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">
        Customer
        {restoringHints && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-[#89968e] normal-case">
            <Loader2 size={12} className="animate-spin" /> Checking existing details...
          </span>
        )}
      </p>
      <div className="relative">
        <label className="block text-sm font-bold">
          Email <span className="font-normal text-[#89968e]">(optional)</span>
          <input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            onFocus={() => setShowEmailSuggestions(emailSuggestions.length > 0)}
            onBlur={onEmailBlur}
            placeholder="customer@email.com"
            className={inputClass}
          />
        </label>
        {showEmailSuggestions && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-[#d8e3d9] bg-white shadow-lg">
            {emailSuggestions.map((c) => (
              <button
                key={c.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectCustomer(c)}
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-[#f5f8f3]"
              >
                <span className="font-semibold text-[#193229]">{c.email}</span>
                <span className="ml-2 text-xs text-[#65756c]">{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {customerHint && <p className="-mt-2 text-xs font-semibold text-[#65756c]">{customerHint}</p>}
      {serviceCount !== null &&
        serviceCount > 0 &&
        (() => {
          const nextVisit = serviceCount + 1;
          const isMilestone = nextVisit % LOYALTY_MILESTONE_EVERY === 0;
          return (
            <p
              className={`-mt-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                isMilestone
                  ? "border-[#ffd9b3] bg-[#fff4e9] font-bold text-[#ff7000]"
                  : "border-[#d8e3d9] bg-[#f5f8f3] text-[#385549]"
              }`}
            >
              {isMilestone
                ? `🎉 This will be their ${ordinal(nextVisit)} service — a loyalty milestone. Consider offering a discount.`
                : `They've had ${serviceCount} previous service${serviceCount === 1 ? "" : "s"} with us. Admin note only — not shown on the invoice.`}
            </p>
          );
        })()}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Name <span className="text-red-600">*</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. John Smith" className={inputClass} />
        </label>
        <label className="text-sm font-bold">
          Phone <span className="text-red-600">*</span>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\-() ]/g, ""))}
            placeholder="e.g. 0412 345 678"
            className={inputClass}
          />
        </label>
      </div>

      <p className="pt-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Vehicle</p>
      {vehiclePicker.length > 0 && (
        <div className="rounded-xl border border-[#ffd9b3] bg-[#fff4e9] p-3">
          <p className="text-xs font-bold text-[#ff7000]">This customer has {vehiclePicker.length} vehicles on file — pick one:</p>
          <div className="mt-2 space-y-1.5">
            {vehiclePicker.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => fillVehicleFields(v)}
                className="block w-full rounded-lg border border-[#d8e3d9] bg-white px-3 py-2 text-left text-sm hover:border-[#ff7000]"
              >
                <span className="font-semibold text-[#193229]">{v.registration_number}</span>
                <span className="ml-2 text-xs text-[#65756c]">
                  {v.make} {v.model}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="relative">
        <label className="block text-sm font-bold">
          Registration number <span className="text-red-600">*</span>
          <input
            value={rego}
            onChange={(e) => onRegoChange(e.target.value)}
            onFocus={() => setShowVehicleSuggestions(vehicleSuggestions.length > 0)}
            onBlur={onRegoBlur}
            placeholder="ABC-123"
            className={inputClass}
          />
        </label>
        {showVehicleSuggestions && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-[#d8e3d9] bg-white shadow-lg">
            {vehicleSuggestions.map((v) => (
              <button
                key={v.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectVehicle(v)}
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-[#f5f8f3]"
              >
                <span className="font-semibold text-[#193229]">{v.registration_number}</span>
                <span className="ml-2 text-xs text-[#65756c]">
                  {v.make} {v.model} &middot; {v.ownerName}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {vehicleHint && <p className="-mt-2 text-xs font-semibold text-[#65756c]">{vehicleHint}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Make <span className="text-red-600">*</span>
          <input
            value={make}
            onChange={(e) => setMake(e.target.value)}
            disabled={vehicleOnFile}
            placeholder="e.g. Toyota"
            className={`${inputClass} disabled:bg-[#f2f5f1]`}
          />
        </label>
        <label className="text-sm font-bold">
          Model <span className="text-red-600">*</span>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={vehicleOnFile}
            placeholder="e.g. Corolla"
            className={`${inputClass} disabled:bg-[#f2f5f1]`}
          />
        </label>
        <label className="text-sm font-bold">
          Year <span className="font-normal text-[#89968e]">(optional)</span>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            disabled={vehicleOnFile}
            placeholder="e.g. 2020"
            className={`no-spinner ${inputClass} disabled:bg-[#f2f5f1]`}
          />
        </label>
        <label className="text-sm font-bold">
          Fuel type
          <select
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value)}
            disabled={vehicleOnFile}
            className={`${inputClass} disabled:bg-[#f2f5f1]`}
          >
            {["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold sm:col-span-2">
          Kilometers driven <span className="text-red-600">*</span>
          <input
            type="number"
            min="0"
            value={odometer}
            onChange={(e) => setOdometer(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder="e.g. 85000"
            className={`no-spinner ${inputClass}`}
          />
        </label>
      </div>

      <p className="pt-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Invoice</p>
      <label className="block text-sm font-bold">
        Invoice date <span className="text-red-600">*</span>
        <input
          type="date"
          value={invoiceDate}
          max={todayInMelbourne()}
          onChange={(e) => setInvoiceDate(e.target.value)}
          className={inputClass}
        />
      </label>
      <ServiceLineRows items={items} serviceOptions={serviceOptions} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />

      <label className="block text-sm font-bold">
        Mechanic notes <span className="font-normal text-[#89968e]">(optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Tyres will need replacing soon, rear bush is worn — recommend checking next visit."
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </label>

      {!isQuote && (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={gstEnabled}
                onChange={(e) => setGstEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-[#d8e3d9] text-[#ff7000] focus:ring-[#ff7000]"
              />
              Add GST
            </label>
            {gstEnabled && (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={gstPercent}
                  onChange={(e) => setGstPercent(e.target.value)}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="no-spinner w-16 rounded-xl border border-[#d8e3d9] bg-white px-2 py-1.5 text-center text-sm outline-none focus:border-[#ff7000]"
                />
                <span className="text-sm font-bold text-[#65756c]">%</span>
              </div>
            )}
          </div>
          <p
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
              gstEnabled ? "border border-[#ffd9b3] bg-[#fff4e9] text-[#ff7000]" : "border border-[#e0e9e0] bg-[#f8faf6] text-[#89968e]"
            }`}
          >
            {gstEnabled
              ? `${gstPercent || 0}% GST ($${gstAmount.toFixed(2)}) will be added to this invoice.`
              : "GST is not added to this invoice."}
          </p>
        </div>
      )}

      <div className="space-y-1.5 rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm">
        <div className="flex justify-between text-[#65756c]">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {discountTotal > 0 && (
          <div className="flex justify-between text-[#b24f43]">
            <span>Discount</span>
            <span>-${discountTotal.toFixed(2)}</span>
          </div>
        )}
        {gstEnabled && gstAmount > 0 && (
          <div className="flex justify-between text-[#65756c]">
            <span>GST ({gstPercent || 0}%)</span>
            <span>${gstAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-[#e0e9e0] pt-1.5 font-black">
          <span>Total</span>
          <span>${grandTotal.toFixed(2)}</span>
        </div>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={clearForm}
          disabled={pending}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60"
        >
          Clear
        </button>
        <button type="submit" disabled={!canSubmit || !invoiceDate} className={`${buttonClass} flex-[2]`}>
          {pending ? "Creating..." : isQuote ? "Create quotation" : "Create invoice"}
        </button>
      </div>
    </form>
  );
}

function InvoiceDetailModal({
  invoice,
  serviceOptions,
  onClose,
  canCreate,
  canUpdate,
  canDelete
}: {
  invoice: InvoiceRecord;
  serviceOptions: ServiceOption[];
  onClose: () => void;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const [paymentMethod, setPaymentMethod] = useState("");
  const [splitMode, setSplitMode] = useState(false);
  const [splits, setSplits] = useState<{ paymentMethod: string; amount: string }[]>(() => {
    const first = Math.round((invoice.amount / 2) * 100) / 100;
    const second = Math.round((invoice.amount - first) * 100) / 100;
    return [
      { paymentMethod: "Cash", amount: first.toFixed(2) },
      { paymentMethod: "Card", amount: second.toFixed(2) }
    ];
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState(false);
  const [converting, setConverting] = useState(false);
  const [converted, setConverted] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  const isQuote = invoice.doc_type === "QUOTE";
  const editable = canUpdate && invoice.status === "OUTSTANDING" && !invoice.appointment_id && !invoice.converted_to_invoice_id;

  function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    const fd = new FormData();
    fd.set("invoiceId", invoice.id);
    startTransition(async () => {
      const result = await deleteInvoice(undefined, fd);
      setDeleting(false);
      if (result?.error) setDeleteError(result.error);
      else setDeleted(true);
    });
  }

  const splitTotalCents = splits.reduce((sum, s) => sum + Math.round((Number(s.amount) || 0) * 100), 0);
  const invoiceCents = Math.round(invoice.amount * 100);
  const splitRemainingCents = invoiceCents - splitTotalCents;
  const splitsValid =
    splits.length >= 2 &&
    splits.every((s) => PAYMENT_METHODS.includes(s.paymentMethod) && Number.isFinite(Number(s.amount)) && Number(s.amount) > 0) &&
    splitRemainingCents === 0;

  function updateSplit(index: number, patch: Partial<{ paymentMethod: string; amount: string }>) {
    setSplits((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function addSplitRow() {
    if (splits.length >= 4) return;
    const remaining = Math.max(0, splitRemainingCents / 100);
    setSplits((prev) => [...prev, { paymentMethod: "Cash", amount: remaining > 0 ? remaining.toFixed(2) : "" }]);
  }

  function removeSplitRow(index: number) {
    if (splits.length <= 2) return;
    setSplits((prev) => prev.filter((_, idx) => idx !== index));
  }

  function recordPayment() {
    if (splitMode) {
      if (!splitsValid) return;
    } else if (!paymentMethod) {
      return;
    }
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("invoiceId", invoice.id);
    if (splitMode) {
      fd.set("splits", JSON.stringify(splits.map((s) => ({ paymentMethod: s.paymentMethod, amount: Number(s.amount) }))));
    } else {
      fd.set("paymentMethod", paymentMethod);
    }
    startTransition(async () => {
      const result = await markInvoicePaid(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  function convert() {
    setConverting(true);
    setError(null);
    const fd = new FormData();
    fd.set("quoteId", invoice.id);
    startTransition(async () => {
      const result = await convertQuoteToInvoice(undefined, fd);
      setConverting(false);
      if (result?.error) setError(result.error);
      else setConverted(true);
    });
  }

  if (editing) {
    return (
      <Modal open onClose={onClose} title={`Edit ${invoiceNumber(invoice.invoice_no, invoice.doc_type)}`} maxWidth="max-w-2xl">
        <EditInvoiceForm invoice={invoice} serviceOptions={serviceOptions} onCancel={() => setEditing(false)} onClose={onClose} />
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title={invoiceNumber(invoice.invoice_no, invoice.doc_type)}>
      {deleted ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            {invoiceNumber(invoice.invoice_no, invoice.doc_type)} deleted.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : confirmingDelete ? (
        <div className="space-y-5">
          {deleteError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{deleteError}</p>
          )}
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p className="font-bold">Delete {invoiceNumber(invoice.invoice_no, invoice.doc_type)}?</p>
            <p className="mt-2">
              This permanently deletes this {isQuote ? "quotation" : "invoice"}
              {invoice.items.length > 0 ? " and its line items" : ""}
              {!isQuote && invoice.status === "PAID" ? ", along with its recorded payment" : ""}. If it was converted from a
              quotation, that quotation will no longer show as converted. This can&apos;t be undone.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-black text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Yes, delete"}
            </button>
          </div>
        </div>
      ) : done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Payment recorded. Invoice marked as paid.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : converted ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Converted to a tax invoice. Find it in the Outstanding tab if it needs any changes.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <p className="flex items-center gap-2 font-bold text-[#193229]">
              <User size={15} /> {invoice.customer?.name ?? "Unknown"}
            </p>
            {invoice.customer?.phone && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Phone size={13} /> {invoice.customer.phone}
              </p>
            )}
            {invoice.customer?.email && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Mail size={13} /> {invoice.customer.email}
              </p>
            )}
            {invoice.vehicle && (
              <p className="mt-2 flex items-center gap-2 text-[#65756c]">
                <Car size={13} /> {invoice.vehicle.make} {invoice.vehicle.model} &middot; {invoice.vehicle.registration_number}
              </p>
            )}
            {invoice.items.length > 1 ? (
              <div className="mt-1 space-y-1">
                {invoice.items.map((item, i) => (
                  <p key={i} className="flex items-center justify-between gap-2 text-[#65756c]">
                    <span className="flex items-center gap-2">
                      <Wrench size={13} /> {item.quantity > 1 && `${item.quantity}× `}
                      {item.title}
                      {item.discount_percent > 0 && (
                        <span className="rounded-full bg-[#fff0e6] px-1.5 py-0.5 text-[10px] font-black text-[#ff7000] uppercase">
                          {item.discount_percent}% off
                        </span>
                      )}
                    </span>
                    <span className="font-semibold text-[#193229]">
                      ${(Math.round(item.amount * item.quantity * (1 - item.discount_percent / 100) * 100) / 100).toFixed(2)}
                    </span>
                  </p>
                ))}
              </div>
            ) : (
              (invoice.items[0]?.title ?? invoice.service?.title) && (
                <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                  <Wrench size={13} /> {invoice.items[0]?.title ?? invoice.service?.title}
                </p>
              )
            )}
            {invoice.appointment && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Calendar size={13} /> {formatDate(invoice.appointment.appointment_date)} ({invoice.appointment.slot_label})
              </p>
            )}
            <p className="mt-3 text-2xl font-black text-[#193229]">${invoice.amount.toFixed(2)}</p>
            <div className="mt-2 flex items-center justify-between">
              <Status value={invoiceStatusValue(invoice)} />
              <div className="flex items-center gap-3">
                {editable && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff7000]"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                )}
              </div>
            </div>
          </div>

          {isQuote ? (
            invoice.converted_to_invoice_id ? (
              <p className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm font-semibold text-[#65756c]">
                Already converted to a tax invoice.
              </p>
            ) : canCreate ? (
              <button onClick={convert} disabled={converting} className={`${buttonClass} w-full`}>
                {converting ? "Converting..." : "Convert to Invoice"}
              </button>
            ) : null
          ) : (
            canUpdate &&
            invoice.status === "OUTSTANDING" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSplitMode(false)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      !splitMode ? "bg-[#193b2e] text-[var(--gold)]" : "border border-[#d8e3d9] bg-white text-[#62766b]"
                    }`}
                  >
                    Single payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode(true)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      splitMode ? "bg-[#193b2e] text-[var(--gold)]" : "border border-[#d8e3d9] bg-white text-[#62766b]"
                    }`}
                  >
                    Split payment
                  </button>
                </div>

                {!splitMode ? (
                  <label className="block text-sm font-bold">
                    Payment method
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
                    >
                      <option value="">Choose how the customer paid</option>
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div className="space-y-2.5 rounded-xl border border-[#d8e3d9] bg-[#f8faf6] p-3">
                    {splits.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <select
                          value={row.paymentMethod}
                          onChange={(e) => updateSplit(idx, { paymentMethod: e.target.value })}
                          className="flex-1 rounded-xl border border-[#d8e3d9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#ff7000]"
                        >
                          {PAYMENT_METHODS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                        <div className="relative w-32">
                          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-[#65756c]">
                            $
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={row.amount}
                            onChange={(e) => updateSplit(idx, { amount: e.target.value })}
                            placeholder="0.00"
                            className="w-full rounded-xl border border-[#d8e3d9] bg-white py-2.5 pr-3 pl-6 text-sm outline-none focus:border-[#ff7000]"
                          />
                        </div>
                        {splits.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeSplitRow(idx)}
                            aria-label="Remove split"
                            className="rounded-lg px-2 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span
                        className={`font-bold ${
                          splitRemainingCents === 0 ? "text-[#2f8a55]" : "text-red-600"
                        }`}
                      >
                        {splitRemainingCents === 0
                          ? `Total matched: $${invoice.amount.toFixed(2)}`
                          : splitRemainingCents > 0
                            ? `Remaining: $${(splitRemainingCents / 100).toFixed(2)}`
                            : `Over by: $${(Math.abs(splitRemainingCents) / 100).toFixed(2)}`}
                      </span>
                      {splits.length < 4 && (
                        <button type="button" onClick={addSplitRow} className="font-bold text-[#ff7000] hover:underline">
                          + Add split
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <button
                  onClick={recordPayment}
                  disabled={pending || (splitMode ? !splitsValid : !paymentMethod)}
                  className={`${buttonClass} w-full`}
                >
                  {pending ? "Recording..." : "Record payment & mark paid"}
                </button>
              </div>
            )
          )}
        </div>
      )}
    </Modal>
  );
}

function EditInvoiceForm({
  invoice,
  serviceOptions,
  onCancel,
  onClose
}: {
  invoice: InvoiceRecord;
  serviceOptions: ServiceOption[];
  onCancel: () => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(invoice.customer?.email ?? "");
  const [name, setName] = useState(invoice.customer?.name ?? "");
  const [phone, setPhone] = useState(invoice.customer?.phone ?? "");
  const [rego, setRego] = useState(invoice.vehicle?.registration_number ?? "");
  const [make, setMake] = useState(invoice.vehicle?.make ?? "");
  const [model, setModel] = useState(invoice.vehicle?.model ?? "");
  const [year, setYear] = useState(invoice.vehicle?.year != null ? String(invoice.vehicle.year) : "");
  const [fuelType, setFuelType] = useState(invoice.vehicle?.fuel_type ?? "Petrol");
  const [odometer, setOdometer] = useState(
    invoice.vehicle?.odometer_reading != null ? String(invoice.vehicle.odometer_reading) : ""
  );
  const [vehicleSuggestions, setVehicleSuggestions] = useState<VehicleSuggestion[]>([]);
  const [showVehicleSuggestions, setShowVehicleSuggestions] = useState(false);
  const [vehicleHint, setVehicleHint] = useState<string | null>(null);
  const regoSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [notes, setNotes] = useState(invoice.notes ?? "");
  const [invoiceDate, setInvoiceDate] = useState(invoice.created_at.slice(0, 10));
  const [gstEnabled, setGstEnabled] = useState(invoice.gst_percent > 0);
  const [gstPercent, setGstPercent] = useState(invoice.gst_percent > 0 ? String(invoice.gst_percent) : "10");
  const {
    items,
    addItem,
    removeItem,
    updateItem,
    subtotal,
    discountTotal,
    total: postDiscountTotal,
    isValid: itemsValid,
    payload
  } = useServiceLines(
    invoice.items.length > 0
      ? invoice.items.map((item, i) => ({
          key: i,
          serviceId: item.service_id ?? "",
          customTitle: item.service_id ? "" : item.title,
          isCustom: !item.service_id,
          quantity: String(item.quantity ?? 1),
          amount: String(item.amount),
          discountPercent: item.discount_percent ? String(item.discount_percent) : ""
        }))
      : [blankServiceLine(0)]
  );

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isQuote = invoice.doc_type === "QUOTE";

  function onRegoChange(value: string) {
    const upper = value.toUpperCase();
    setRego(upper);
    setVehicleHint(null);
    if (regoSearchTimer.current) clearTimeout(regoSearchTimer.current);
    if (upper.trim().length < 2) {
      setVehicleSuggestions([]);
      setShowVehicleSuggestions(false);
      return;
    }
    regoSearchTimer.current = setTimeout(async () => {
      const results = await searchVehiclesByRego(upper);
      setVehicleSuggestions(results);
      setShowVehicleSuggestions(results.length > 0);
    }, 250);
  }

  function selectVehicle(v: VehicleSuggestion) {
    setRego(v.registration_number);
    setMake(v.make);
    setModel(v.model);
    setYear(v.year === null ? "" : String(v.year));
    setFuelType(v.fuel_type);
    setOdometer(v.odometer_reading === null ? "" : String(v.odometer_reading));
    setVehicleSuggestions([]);
    setShowVehicleSuggestions(false);
    const sameCustomer = email.trim() !== "" && v.ownerEmail !== null && v.ownerEmail.toLowerCase() === email.trim().toLowerCase();
    setVehicleHint(
      sameCustomer
        ? `On file — owner: ${v.ownerName}${v.ownerEmail ? ` (${v.ownerEmail})` : ""}`
        : `Belongs to a different customer — ${v.ownerName}${v.ownerEmail ? ` (${v.ownerEmail})` : ""}. Saving will fail unless this invoice's customer matches.`
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("invoiceId", invoice.id);
    fd.set("email", email);
    fd.set("name", name);
    fd.set("phone", phone);
    fd.set("registrationNumber", rego);
    fd.set("make", make);
    fd.set("model", model);
    fd.set("year", year);
    fd.set("fuelType", fuelType);
    fd.set("odometerReading", odometer);
    fd.set("notes", notes);
    fd.set("invoiceDate", invoiceDate);
    fd.set("gstEnabled", String(gstEnabled));
    fd.set("gstPercent", gstPercent);
    fd.set("items", JSON.stringify(payload()));
    startTransition(async () => {
      const result = await updateManualInvoice(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onClose();
    });
  }

  const gstAmount = gstEnabled && !isQuote ? Math.round(postDiscountTotal * ((Number(gstPercent) || 0) / 100) * 100) / 100 : 0;
  const grandTotal = Math.round((postDiscountTotal + gstAmount) * 100) / 100;
  const gstValid = isQuote || !gstEnabled || (Number(gstPercent) >= 0 && Number(gstPercent) <= 100 && gstPercent.trim() !== "");

  const canSubmit =
    name.trim() &&
    phone.trim() &&
    rego.trim() &&
    make.trim() &&
    model.trim() &&
    odometer.trim() !== "" &&
    invoiceDate &&
    itemsValid &&
    gstValid &&
    !pending;

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Customer</p>
      <label className="block text-sm font-bold">
        Email <span className="font-normal text-[#89968e]">(optional)</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Name <span className="text-red-600">*</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </label>
        <label className="text-sm font-bold">
          Phone <span className="text-red-600">*</span>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\-() ]/g, ""))}
            className={inputClass}
          />
        </label>
      </div>

      <p className="pt-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Vehicle</p>
      <div className="relative">
        <label className="block text-sm font-bold">
          Registration number <span className="text-red-600">*</span>
          <input
            value={rego}
            onChange={(e) => onRegoChange(e.target.value)}
            onFocus={() => setShowVehicleSuggestions(vehicleSuggestions.length > 0)}
            onBlur={() => setTimeout(() => setShowVehicleSuggestions(false), 150)}
            className={inputClass}
          />
        </label>
        {showVehicleSuggestions && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-[#d8e3d9] bg-white shadow-lg">
            {vehicleSuggestions.map((v) => (
              <button
                key={v.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectVehicle(v)}
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-[#f5f8f3]"
              >
                <span className="font-semibold text-[#193229]">{v.registration_number}</span>
                <span className="ml-2 text-xs text-[#65756c]">
                  {v.make} {v.model} &middot; {v.ownerName}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {vehicleHint && <p className="-mt-2 text-xs font-semibold text-[#65756c]">{vehicleHint}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Make <span className="text-red-600">*</span>
          <input value={make} onChange={(e) => setMake(e.target.value)} className={inputClass} />
        </label>
        <label className="text-sm font-bold">
          Model <span className="text-red-600">*</span>
          <input value={model} onChange={(e) => setModel(e.target.value)} className={inputClass} />
        </label>
        <label className="text-sm font-bold">
          Year <span className="font-normal text-[#89968e]">(optional)</span>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            className={`no-spinner ${inputClass}`}
          />
        </label>
        <label className="text-sm font-bold">
          Fuel type
          <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className={inputClass}>
            {["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold sm:col-span-2">
          Kilometers driven <span className="text-red-600">*</span>
          <input
            type="number"
            min="0"
            value={odometer}
            onChange={(e) => setOdometer(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            className={`no-spinner ${inputClass}`}
          />
        </label>
      </div>

      <p className="pt-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Invoice</p>
      <label className="block text-sm font-bold">
        Invoice date <span className="text-red-600">*</span>
        <input
          type="date"
          value={invoiceDate}
          max={todayInMelbourne()}
          onChange={(e) => setInvoiceDate(e.target.value)}
          className={inputClass}
        />
      </label>
      <ServiceLineRows items={items} serviceOptions={serviceOptions} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />

      <label className="block text-sm font-bold">
        Mechanic notes <span className="font-normal text-[#89968e]">(optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Tyres will need replacing soon, rear bush is worn — recommend checking next visit."
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </label>

      {isQuote && (
        <p className="rounded-lg border border-[#d8e3d9] bg-[#f5f8f3] px-3 py-2 text-xs font-semibold text-[#65756c]">
          Quotations are GST-free — convert this to an invoice to add GST.
        </p>
      )}
      {!isQuote && (
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={gstEnabled}
              onChange={(e) => setGstEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-[#d8e3d9] text-[#ff7000] focus:ring-[#ff7000]"
            />
            Add GST
          </label>
          {gstEnabled && (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={gstPercent}
                onChange={(e) => setGstPercent(e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
                className="no-spinner w-16 rounded-xl border border-[#d8e3d9] bg-white px-2 py-1.5 text-center text-sm outline-none focus:border-[#ff7000]"
              />
              <span className="text-sm font-bold text-[#65756c]">%</span>
            </div>
          )}
        </div>
        <p
          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
            gstEnabled ? "border border-[#ffd9b3] bg-[#fff4e9] text-[#ff7000]" : "border border-[#e0e9e0] bg-[#f8faf6] text-[#89968e]"
          }`}
        >
          {gstEnabled
            ? `${gstPercent || 0}% GST ($${gstAmount.toFixed(2)}) will be added to this invoice.`
            : "GST is not added to this invoice."}
        </p>
      </div>
      )}

      <div className="space-y-1.5 rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm">
        <div className="flex justify-between text-[#65756c]">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {discountTotal > 0 && (
          <div className="flex justify-between text-[#b24f43]">
            <span>Discount</span>
            <span>-${discountTotal.toFixed(2)}</span>
          </div>
        )}
        {gstEnabled && gstAmount > 0 && (
          <div className="flex justify-between text-[#65756c]">
            <span>GST ({gstPercent || 0}%)</span>
            <span>${gstAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-[#e0e9e0] pt-1.5 font-black">
          <span>Total</span>
          <span>${grandTotal.toFixed(2)}</span>
        </div>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60"
        >
          Cancel
        </button>
        <button type="submit" disabled={!canSubmit} className={`${buttonClass} flex-1`}>
          {pending ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
