"use client";

import { startTransition, useEffect, useState } from "react";
import { Calendar, Clock3, Mail, Phone, User } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  adminRescheduleAppointment,
  completeAppointmentWithInvoice,
  getAppointmentHistory,
  respondToRescheduleRequest,
  updateAppointmentStatus
} from "@/app/actions/appointments-admin";
import { getSlotsForDate } from "@/app/actions/slots";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { AdminAppointmentRecord, RescheduleHistoryRecord } from "@/lib/appointments/dal";
import type { AdminSlotStatus } from "@/lib/slots/dal";

const TABS = ["All", "Pending Approval", "Reschedule Requests", "Confirmed", "In Progress", "Completed", "Closed"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60";
const dangerClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#e8b9b3] bg-white px-4 text-xs font-bold text-[#b24f43] transition hover:bg-[#faeeec] disabled:opacity-60";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function matchesTab(tab: Tab, status: string) {
  switch (tab) {
    case "All":
      return true;
    case "Pending Approval":
      return status === "PENDING_APPROVAL";
    case "Reschedule Requests":
      return status === "RESCHEDULE_REQUESTED";
    case "Confirmed":
      return status === "CONFIRMED";
    case "In Progress":
      return status === "IN_PROGRESS";
    case "Completed":
      return status === "COMPLETED";
    case "Closed":
      return ["REJECTED", "CANCELLED", "NO_SHOW"].includes(status);
  }
}

export function AppointmentsManager({
  title,
  description,
  navTitle,
  appointments
}: {
  title: string;
  description: string;
  navTitle: string;
  appointments: AdminAppointmentRecord[];
}) {
  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminAppointmentRecord | null>(null);

  const counts = Object.fromEntries(TABS.map((t) => [t, appointments.filter((a) => matchesTab(t, a.status)).length])) as Record<
    Tab,
    number
  >;

  const q = search.trim().toLowerCase();
  const filtered = appointments.filter(
    (a) =>
      matchesTab(tab, a.status) &&
      (q === "" ||
        (a.customer?.name ?? "").toLowerCase().includes(q) ||
        (a.vehicle?.registration_number ?? "").toLowerCase().includes(q))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-4">
        <input
          placeholder="Search by customer name or vehicle no."
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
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
          <table className="w-full min-w-[1000px] text-left">
            <thead className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Customer</th>
                <th className="px-4 py-4">Vehicle</th>
                <th className="px-4 py-4">Service</th>
                <th className="px-4 py-4">Date / slot</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No appointments in this view.
                  </td>
                </tr>
              ) : (
                paged.map((a) => (
                  <tr key={a.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">{a.customer?.name ?? "—"}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{a.vehicle ? `${a.vehicle.make} ${a.vehicle.model}` : "—"}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{a.service?.title ?? "—"}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">
                      {formatDate(a.appointment_date)}
                      <small className="mt-1 block font-bold text-[#ff7000]">{a.slot_label}</small>
                    </td>
                    <td className="px-4 py-5">
                      <Status value={a.status} />
                    </td>
                    <td className="px-6 py-5">
                      <button onClick={() => setSelected(a)} className="text-xs font-bold text-[#ff7000]">
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>

      {selected && <AppointmentDetailModal appointment={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function AppointmentDetailModal({ appointment, onClose }: { appointment: AdminAppointmentRecord; onClose: () => void }) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "appointments", "update");
  const canCreateInvoice = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices", "create");

  const [history, setHistory] = useState<RescheduleHistoryRecord[] | null>(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    getAppointmentHistory(appointment.id).then(setHistory);
  }, [appointment.id]);

  return (
    <Modal open onClose={onClose} title="Manage appointment">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">{done}</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : rescheduling ? (
        <RescheduleForm appointment={appointment} onDone={(msg) => setDone(msg)} onCancel={() => setRescheduling(false)} />
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <p className="flex items-center gap-2 font-bold text-[#193229]">
              <User size={15} /> {appointment.customer?.name ?? "Unknown"}
            </p>
            {appointment.customer?.phone && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Phone size={13} /> {appointment.customer.phone}
              </p>
            )}
            {appointment.customer?.email && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Mail size={13} /> {appointment.customer.email}
              </p>
            )}
            <p className="mt-3 text-[#65756c]">
              {appointment.vehicle
                ? `${appointment.vehicle.make} ${appointment.vehicle.model} · ${appointment.vehicle.registration_number}`
                : "No vehicle"}{" "}
              &middot; {appointment.service?.title ?? "No service"}
            </p>
            <p className="mt-2 flex items-center gap-2 font-bold text-[#193229]">
              <Calendar size={14} /> {formatDate(appointment.appointment_date)} <Clock3 size={14} className="ml-2" />{" "}
              {appointment.slot_label}
            </p>
            {appointment.customer_notes && <p className="mt-2 text-xs text-[#65756c]">Customer notes: {appointment.customer_notes}</p>}
            {(appointment.status === "REJECTED" || appointment.status === "CANCELLED") && appointment.admin_notes && (
              <p className="mt-2 text-xs font-semibold text-[#b4574a]">Reason: {appointment.admin_notes}</p>
            )}
            <div className="mt-3">
              <Status value={appointment.status} />
            </div>
          </div>

          {canUpdate && appointment.status === "PENDING_APPROVAL" && (
            <PendingApprovalActions appointment={appointment} onDone={setDone} onReschedule={() => setRescheduling(true)} />
          )}
          {canUpdate && appointment.status === "CONFIRMED" && (
            <ConfirmedActions appointment={appointment} onDone={setDone} onReschedule={() => setRescheduling(true)} />
          )}
          {canUpdate && canCreateInvoice && appointment.status === "IN_PROGRESS" && (
            <InProgressActions appointment={appointment} onDone={setDone} />
          )}
          {canUpdate && appointment.status === "RESCHEDULE_REQUESTED" && (
            <RescheduleRequestActions appointment={appointment} onDone={setDone} />
          )}

          {history === null
            ? null
            : history.length > 0 && (
                <div>
                  <p className="text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">Reschedule history</p>
                  <div className="mt-2 space-y-2">
                    {history.map((h) => (
                      <div key={h.id} className="rounded-xl border border-[#e4ebe5] bg-white p-3 text-xs text-[#65756c]">
                        <p>
                          <span className="font-bold text-[#193229]">
                            {formatDate(h.previous_date)} ({h.previous_slot_label})
                          </span>{" "}
                          &rarr;{" "}
                          <span className="font-bold text-[#193229]">
                            {formatDate(h.new_date)} ({h.new_slot_label})
                          </span>
                        </p>
                        <p className="mt-1">
                          Changed by {h.changed_by_role} &middot;{" "}
                          {new Date(h.created_at).toLocaleString("en-AU", {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit"
                          })}
                        </p>
                        {h.reason && <p className="mt-1">Reason: {h.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
        </div>
      )}
    </Modal>
  );
}

function PendingApprovalActions({
  appointment,
  onDone,
  onReschedule
}: {
  appointment: AdminAppointmentRecord;
  onDone: (msg: string) => void;
  onReschedule: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function approve() {
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("action", "approve");
    startTransition(async () => {
      const result = await updateAppointmentStatus(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone("Appointment approved and confirmed.");
    });
  }

  function reject() {
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("action", "reject");
    fd.set("reason", reason);
    startTransition(async () => {
      const result = await updateAppointmentStatus(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone("Appointment rejected.");
    });
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
      {rejecting ? (
        <div className="space-y-3">
          <textarea
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
          />
          <div className="flex gap-3">
            <button onClick={() => setRejecting(false)} className={secondaryClass}>
              Back
            </button>
            <button onClick={reject} disabled={pending} className={`${dangerClass} flex-1`}>
              {pending ? "Rejecting..." : "Confirm reject"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button onClick={approve} disabled={pending} className={buttonClass}>
            {pending ? "Approving..." : "Approve"}
          </button>
          <button onClick={() => setRejecting(true)} disabled={pending} className={dangerClass}>
            Reject
          </button>
          <button onClick={onReschedule} disabled={pending} className={secondaryClass}>
            Reschedule instead
          </button>
        </div>
      )}
    </div>
  );
}

function ConfirmedActions({
  appointment,
  onDone,
  onReschedule
}: {
  appointment: AdminAppointmentRecord;
  onDone: (msg: string) => void;
  onReschedule: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmingNoShow, setConfirmingNoShow] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run(action: string, message: string, extra?: Record<string, string>) {
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("action", action);
    Object.entries(extra ?? {}).forEach(([k, v]) => fd.set(k, v));
    startTransition(async () => {
      const result = await updateAppointmentStatus(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone(message);
    });
  }

  return (
    <div className="space-y-3">
      <ConfirmDialog
        open={confirmingNoShow}
        title="Mark as no-show?"
        message="This marks the appointment as a no-show. The customer will not be notified automatically."
        confirmLabel="Mark no-show"
        danger
        onConfirm={() => {
          setConfirmingNoShow(false);
          run("noShow", "Appointment marked as no-show.");
        }}
        onCancel={() => setConfirmingNoShow(false)}
      />
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
      {cancelling ? (
        <div className="space-y-3">
          <textarea
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
          />
          <div className="flex gap-3">
            <button onClick={() => setCancelling(false)} className={secondaryClass}>
              Back
            </button>
            <button
              onClick={() => run("cancel", "Appointment cancelled.", { reason })}
              disabled={pending}
              className={`${dangerClass} flex-1`}
            >
              {pending ? "Cancelling..." : "Confirm cancel"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button onClick={() => run("start", "Marked as in progress.")} disabled={pending} className={buttonClass}>
            Start service
          </button>
          <button onClick={onReschedule} disabled={pending} className={secondaryClass}>
            Reschedule
          </button>
          <button onClick={() => setConfirmingNoShow(true)} disabled={pending} className={secondaryClass}>
            No-show
          </button>
          <button onClick={() => setCancelling(true)} disabled={pending} className={dangerClass}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function InProgressActions({ appointment, onDone }: { appointment: AdminAppointmentRecord; onDone: (msg: string) => void }) {
  const [pending, setPending] = useState(false);
  const [enteringAmount, setEnteringAmount] = useState(false);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  function complete() {
    if (!amount || Number(amount) <= 0) return;
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("amount", amount);
    if (notes.trim()) fd.set("notes", notes.trim());
    startTransition(async () => {
      const result = await completeAppointmentWithInvoice(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone("Appointment marked as completed and an invoice was created.");
    });
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
      {enteringAmount ? (
        <div className="space-y-3">
          <label className="block text-sm font-bold">
            Actual service amount
            <div className="relative mt-2">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-[#65756c]">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#d8e3d9] bg-white py-3 pr-4 pl-8 text-sm outline-none focus:border-[#ff7000]"
              />
            </div>
          </label>
          <label className="block text-sm font-bold">
            Description / Notes <span className="font-normal text-[#89968e]">(optional)</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Work performed, parts replaced, or notes for the invoice"
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          <p className="text-xs text-[#89968e]">An invoice for this amount will be created automatically.</p>
          <div className="flex gap-3">
            <button onClick={() => setEnteringAmount(false)} disabled={pending} className={secondaryClass}>
              Back
            </button>
            <button onClick={complete} disabled={pending || !amount || Number(amount) <= 0} className={`${buttonClass} flex-1`}>
              {pending ? "Completing..." : "Complete & create invoice"}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setEnteringAmount(true)} disabled={pending} className={buttonClass}>
          Mark completed
        </button>
      )}
    </div>
  );
}

function RescheduleRequestActions({ appointment, onDone }: { appointment: AdminAppointmentRecord; onDone: (msg: string) => void }) {
  const [pending, setPending] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function respond(decision: "approve" | "reject") {
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("decision", decision);
    fd.set("reason", reason);
    startTransition(async () => {
      const result = await respondToRescheduleRequest(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone(decision === "approve" ? "Reschedule request approved." : "Reschedule request rejected.");
    });
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
      <div className="rounded-xl border border-[rgba(255,112,0,0.3)] bg-[rgba(255,112,0,0.06)] p-3 text-sm">
        <p className="text-[#65756c]">
          Currently confirmed:{" "}
          <span className="font-bold text-[#193229]">
            {formatDate(appointment.appointment_date)} ({appointment.slot_label})
          </span>
        </p>
        {appointment.requested_date && appointment.requested_slot_key && (
          <p className="mt-1 text-[#65756c]">
            Customer requested:{" "}
            <span className="font-bold text-[#ff7000]">
              {formatDate(appointment.requested_date)} ({appointment.requested_slot_label})
            </span>
          </p>
        )}
        {appointment.requested_reason && (
          <p className="mt-1 text-[#65756c]">
            Customer&apos;s reason: <span className="font-semibold text-[#193229]">{appointment.requested_reason}</span>
          </p>
        )}
      </div>
      {rejecting ? (
        <div className="space-y-3">
          <textarea
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
          />
          <div className="flex gap-3">
            <button onClick={() => setRejecting(false)} className={secondaryClass}>
              Back
            </button>
            <button onClick={() => respond("reject")} disabled={pending} className={`${dangerClass} flex-1`}>
              {pending ? "Rejecting..." : "Confirm reject"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button onClick={() => respond("approve")} disabled={pending} className={buttonClass}>
            {pending ? "Approving..." : "Approve request"}
          </button>
          <button onClick={() => setRejecting(true)} disabled={pending} className={dangerClass}>
            Reject request
          </button>
        </div>
      )}
    </div>
  );
}

function RescheduleForm({
  appointment,
  onDone,
  onCancel
}: {
  appointment: AdminAppointmentRecord;
  onDone: (msg: string) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(appointment.appointment_date);
  const [slots, setSlots] = useState<AdminSlotStatus[] | null>(null);
  const [slotsDate, setSlotsDate] = useState<string | null>(null);
  const [slotKey, setSlotKey] = useState<string | null>(appointment.slot_key);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSlotsForDate(date).then((data) => {
      setSlots(data);
      setSlotsDate(date);
    });
  }, [date]);

  const loadingSlots = slotsDate !== date;

  function otherBookingsCount(slot: AdminSlotStatus) {
    return slot.appointments.filter((a) => a.id !== appointment.id).length;
  }

  function isSelectable(slot: AdminSlotStatus) {
    if (slot.blocked) return false;
    return otherBookingsCount(slot) < slot.capacity;
  }

  function submit() {
    if (!slotKey) return;
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("newDate", date);
    fd.set("newSlotKey", slotKey);
    fd.set("reason", reason);
    startTransition(async () => {
      const result = await adminRescheduleAppointment(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onDone("Appointment rescheduled and confirmed. The customer has been notified.");
    });
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

      <label className="block text-sm font-bold">
        New date
        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setSlotKey(null);
          }}
          className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
        />
      </label>

      <div>
        <span className="block text-sm font-bold">New time slot</span>
        <div className="mt-2 grid gap-2">
          {loadingSlots || !slots ? (
            <p className="text-sm text-[#65756c]">Loading slots...</p>
          ) : (
            slots.map((slot) => {
              const selectable = isSelectable(slot);
              const count = slot.appointments.length;
              const isCurrentSlot = date === appointment.appointment_date && slot.key === appointment.slot_key;
              return (
                <label
                  key={slot.key}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${!selectable ? "cursor-not-allowed border-[#e4ebe5] bg-[#f5f7f4] text-[#a5b0a9]" : slotKey === slot.key ? "cursor-pointer border-[#ff7000] bg-[rgba(255,112,0,0.08)]" : "cursor-pointer border-[#d8e3d9] bg-white hover:border-[#ff7000]/60"}`}
                >
                  <span className="flex items-center gap-2">
                    {slot.label}
                    {slot.blocked ? (
                      <span className="rounded-full bg-[rgba(178,79,74,0.12)] px-2 py-0.5 text-[10px] font-bold text-[#b24f43] uppercase">
                        Blocked
                      </span>
                    ) : (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          count >= slot.capacity
                            ? "bg-[rgba(178,79,74,0.12)] text-[#b24f43]"
                            : count > 0
                              ? "bg-[rgba(255,112,0,0.12)] text-[#ff7000]"
                              : "bg-[rgba(49,128,85,0.12)] text-[#318055]"
                        }`}
                      >
                        {count >= slot.capacity ? "Full" : `${count}/${slot.capacity} booked`}
                      </span>
                    )}
                    {isCurrentSlot && (
                      <span className="rounded-full bg-[#e4ebe5] px-2 py-0.5 text-[10px] font-bold text-[#65756c] uppercase">Current</span>
                    )}
                  </span>
                  <input
                    type="radio"
                    disabled={!selectable}
                    checked={slotKey === slot.key}
                    onChange={() => setSlotKey(slot.key)}
                    className="h-4 w-4 accent-[#ff7000]"
                  />
                </label>
              );
            })
          )}
        </div>
      </div>

      <label className="block text-sm font-bold">
        Reason <span className="font-normal text-[#89968e]">(optional)</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
        />
      </label>

      <div className="flex gap-3">
        <button onClick={onCancel} className={secondaryClass}>
          Back
        </button>
        <button onClick={submit} disabled={pending || !slotKey} className={`${buttonClass} flex-1`}>
          {pending ? "Saving..." : "Confirm reschedule"}
        </button>
      </div>
    </div>
  );
}
