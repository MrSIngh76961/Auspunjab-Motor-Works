"use client";

import { startTransition, useState } from "react";
import { Calendar, Phone, User, Wrench } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { AdminBookSlotModal, type AdminServiceOption } from "@/components/admin/admin-book-slot-modal";
import { updateQuickBookingStatus } from "@/app/actions/quick-bookings-admin";
import { todayInMelbourne } from "@/lib/datetime/melbourne";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { QuickBookingRecord } from "@/lib/quick-bookings/dal";

const TABS = ["All", "New", "Contacted", "Converted", "Closed"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60";

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function matchesTab(tab: Tab, status: string) {
  return tab === "All" || tab === status;
}

export function QuickBookingsManager({
  title,
  description,
  navTitle,
  quickBookings,
  serviceOptions = []
}: {
  title: string;
  description: string;
  navTitle: string;
  quickBookings: QuickBookingRecord[];
  serviceOptions?: AdminServiceOption[];
}) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "quick-bookings", "update");

  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<QuickBookingRecord | null>(null);
  const [bookingTarget, setBookingTarget] = useState<QuickBookingRecord | null>(null);

  const q = search.trim().toLowerCase();

  const counts = Object.fromEntries(TABS.map((t) => [t, quickBookings.filter((qb) => matchesTab(t, qb.status)).length])) as Record<
    Tab,
    number
  >;
  const filtered = quickBookings.filter(
    (qb) =>
      matchesTab(tab, qb.status) &&
      (q === "" || qb.name.toLowerCase().includes(q) || (qb.phone ?? "").toLowerCase().includes(q))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-4">
        <input
          placeholder="Search by name or phone"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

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
          <table className="w-full min-w-[900px] text-left">
            <thead className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-4 py-4">Phone</th>
                <th className="px-4 py-4">Service</th>
                <th className="px-4 py-4">Preferred date</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No enquiries in this view.
                  </td>
                </tr>
              ) : (
                paged.map((q) => (
                  <tr key={q.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">{q.name}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{q.phone}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{q.service_hint ?? "—"}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">
                      {serviceOptions.length > 0 && q.status !== "Converted" ? (
                        <button
                          type="button"
                          onClick={() => setBookingTarget(q)}
                          className="font-semibold text-[#ff7000] hover:underline"
                          title="Click to book a slot for this enquiry"
                        >
                          {q.preferred_date ? formatDate(q.preferred_date) : "Pick slot"}
                        </button>
                      ) : (
                        formatDate(q.preferred_date)
                      )}
                    </td>
                    <td className="px-4 py-5">
                      <Status value={q.status} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        {serviceOptions.length > 0 && q.status !== "Converted" && (
                          <button type="button" onClick={() => setBookingTarget(q)} className="text-xs font-bold text-[#2f8a55] hover:underline">
                            Book slot
                          </button>
                        )}
                        {canUpdate && (
                          <button onClick={() => setSelected(q)} className="text-xs font-bold text-[#ff7000]">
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
        <QuickBookingDetailModal
          quickBooking={selected}
          canBook={serviceOptions.length > 0}
          onBook={() => {
            const target = selected;
            setSelected(null);
            setBookingTarget(target);
          }}
          onClose={() => setSelected(null)}
        />
      )}

      {bookingTarget && (
        <AdminBookSlotModal
          initialDate={bookingTarget.preferred_date || todayInMelbourne()}
          serviceOptions={serviceOptions}
          prefill={{
            name: bookingTarget.name,
            phone: bookingTarget.phone,
            serviceHint: bookingTarget.service_hint ?? undefined,
            quickBookingId: bookingTarget.id
          }}
          onClose={() => setBookingTarget(null)}
        />
      )}
    </>
  );
}

function QuickBookingDetailModal({
  quickBooking,
  canBook,
  onBook,
  onClose
}: {
  quickBooking: QuickBookingRecord;
  canBook: boolean;
  onBook: () => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState(quickBooking.status);
  const [adminNotes, setAdminNotes] = useState(quickBooking.admin_notes ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function save(nextStatus: string) {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", quickBooking.id);
    fd.set("status", nextStatus);
    fd.set("adminNotes", adminNotes);
    startTransition(async () => {
      const result = await updateQuickBookingStatus(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else {
        setStatus(nextStatus);
        setDone(true);
      }
    });
  }

  return (
    <Modal open onClose={onClose} title="Quick booking enquiry">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">Updated.</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <p className="flex items-center gap-2 font-bold text-[#193229]">
              <User size={15} /> {quickBooking.name}
            </p>
            <p className="mt-1 flex items-center gap-2 text-[#65756c]">
              <Phone size={13} /> {quickBooking.phone}
            </p>
            {quickBooking.service_hint && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Wrench size={13} /> {quickBooking.service_hint}
              </p>
            )}
            {quickBooking.preferred_date && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Calendar size={13} /> Preferred: {formatDate(quickBooking.preferred_date)}
              </p>
            )}
            <div className="mt-3">
              <Status value={status} />
            </div>
          </div>

          <label className="block text-sm font-bold">
            Admin notes <span className="font-normal text-[#89968e]">(optional)</span>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={3}
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
            />
          </label>

          <div className="flex flex-wrap gap-3">
            {status !== "Contacted" && (
              <button onClick={() => save("Contacted")} disabled={pending} className={secondaryClass}>
                Mark Contacted
              </button>
            )}
            {status !== "Converted" && canBook && (
              <button type="button" onClick={onBook} disabled={pending} className={buttonClass}>
                Book &amp; Convert
              </button>
            )}
            {status !== "Converted" && (
              <button onClick={() => save("Converted")} disabled={pending} className={canBook ? secondaryClass : buttonClass}>
                Mark Converted
              </button>
            )}
            {status !== "Closed" && (
              <button onClick={() => save("Closed")} disabled={pending} className={secondaryClass}>
                Close
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
