"use client";

import Image from "next/image";
import { startTransition, useEffect, useState } from "react";
import {
  CalendarDays,
  Car,
  CheckCircle2,
  Clock3,
  MapPin,
  MoreHorizontal,
  RefreshCw,
  Star,
  StickyNote,
  Trash2,
  XCircle
} from "lucide-react";
import { PortalCard, PortalSectionHeading, PortalShell } from "@/components/customer/portal-shell";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReviewModal } from "@/components/customer/review-modal";
import { deleteReview } from "@/app/actions/reviews";
import { getSlotsForBooking, requestReschedule } from "@/app/actions/appointments";
import type { CustomerAppointmentRecord } from "@/lib/appointments/dal";
import type { TimeSlot } from "@/lib/slots/dal";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";
import type { SlotAvailability } from "@/lib/slots/dal";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

function weekdayLabel(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long" });
}

const tabs = ["Upcoming", "Completed", "Cancelled"] as const;
type AppointmentTab = (typeof tabs)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d7e1da] px-4 text-sm font-bold text-[#385549] transition hover:border-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]";

function matchesTab(tab: AppointmentTab, status: string) {
  if (tab === "Upcoming") return ["PENDING_APPROVAL", "CONFIRMED", "IN_PROGRESS", "RESCHEDULE_REQUESTED"].includes(status);
  if (tab === "Completed") return status === "COMPLETED";
  return ["REJECTED", "CANCELLED", "NO_SHOW"].includes(status);
}

function prettyStatus(status: string) {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <span className="flex text-[#ff7000]">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={14} className={n <= rating ? "fill-current" : ""} />
      ))}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isGood = status === "CONFIRMED" || status === "COMPLETED";
  const isBad = status === "REJECTED" || status === "CANCELLED" || status === "NO_SHOW";
  const styles = isGood ? "bg-[#eaf5ed] text-[#378258]" : isBad ? "bg-[#fae7e3] text-[#b4574a]" : "bg-[rgba(255,112,0,0.1)] text-[#ff7000]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${styles}`}>
      {isGood ? <CheckCircle2 size={14} /> : isBad ? <XCircle size={14} /> : <Clock3 size={14} />}
      {prettyStatus(status)}
    </span>
  );
}

export function AppointmentsPage({
  appointments,
  focusAppointmentId,
  focusAction,
  initialTab
}: {
  appointments: CustomerAppointmentRecord[];
  focusAppointmentId?: string;
  focusAction?: string;
  initialTab?: string;
}) {
  const { name: workshopName } = useWorkshopBranding();
  const focused = focusAppointmentId ? appointments.find((a) => a.id === focusAppointmentId) : undefined;

  const [tab, setTab] = useState<AppointmentTab>(() => {
    if (focused) {
      return matchesTab("Upcoming", focused.status) ? "Upcoming" : matchesTab("Completed", focused.status) ? "Completed" : "Cancelled";
    }
    const fromParam = tabs.find((t) => t.toLowerCase() === initialTab?.toLowerCase());
    return fromParam ?? "Upcoming";
  });
  const [detailsFor, setDetailsFor] = useState<CustomerAppointmentRecord | null>(() =>
    focused && focusAction !== "reschedule" ? focused : null
  );
  const [rescheduleFor, setRescheduleFor] = useState<CustomerAppointmentRecord | null>(() =>
    focused && focusAction === "reschedule" && focused.status === "CONFIRMED" ? focused : null
  );
  const [reviewFor, setReviewFor] = useState<CustomerAppointmentRecord | null>(null);
  const [editingReview, setEditingReview] = useState<CustomerAppointmentRecord | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  useEffect(() => {
    if (focusAppointmentId) window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear the focus query param once, not on every render
  }, []);

  const filtered = appointments.filter((a) => matchesTab(tab, a.status));

  return (
    <PortalShell activeSection="appointments" title="My appointments" eyebrow="Your schedule">
      <PortalSectionHeading
        eyebrow="Your schedule"
        title="My appointments"
        description="Keep every workshop visit organised, with the details you need before you arrive."
      />

      <PortalCard className="mb-6 overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e4ebe5] bg-white/45 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-bold text-[#193229]">Appointment overview</p>
            <p className="mt-1 text-xs text-[#75837b]">Select a status to review your workshop visits.</p>
          </div>
          <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#dce6de] bg-[#f7faf6] p-1">
            {tabs.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`min-h-10 rounded-lg px-4 text-sm font-bold whitespace-nowrap transition ${tab === item ? "bg-[#193b2e] text-[#f3c45a] shadow-sm" : "text-[#63736a] hover:bg-white"}`}
              >
                {item}
                <span className="ml-2 text-xs opacity-60">{appointments.filter((a) => matchesTab(item, a.status)).length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm text-[#75837b] sm:px-6">
          <span>
            Showing <strong className="text-[#193229]">{filtered.length}</strong> {filtered.length === 1 ? "appointment" : "appointments"}
          </span>
          <span className="hidden sm:inline">{workshopName}</span>
        </div>
      </PortalCard>

      {filtered.length === 0 ? (
        <PortalCard className="p-10 text-center">
          <p className="text-lg font-bold text-[#193229]">No {tab.toLowerCase()} appointments</p>
          <p className="mt-2 text-sm text-[#65756c]">Your appointment history will appear here.</p>
        </PortalCard>
      ) : (
        <div className="space-y-4">
          {filtered.map((appointment) => (
            <PortalCard key={appointment.id} className="group overflow-hidden">
              <div className="flex flex-col md:flex-row">
                <div className="relative h-52 w-full shrink-0 overflow-hidden bg-[#e4eee9] md:h-auto md:min-h-[190px] md:w-56">
                  {appointment.service?.imageUrl ? (
                    <Image
                      src={appointment.service.imageUrl}
                      alt={appointment.service.title}
                      fill
                      sizes="224px"
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#8fae9d]">
                      <Car size={40} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#10251b]/65 via-transparent to-transparent" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold tracking-[0.16em] text-[#ff7000] uppercase">
                          {tab === "Upcoming" ? "Next visit" : "Service record"}
                        </p>
                        <h3 className="mt-2 text-xl font-bold text-[#193229]">{appointment.service?.title ?? "Service"}</h3>
                        <p className="mt-1 text-sm text-[#65756c]">
                          {appointment.vehicle
                            ? `${appointment.vehicle.make} ${appointment.vehicle.model} - ${appointment.vehicle.registration_number}`
                            : "—"}
                        </p>
                      </div>
                      <StatusBadge status={appointment.status} />
                    </div>
                    <div className="grid gap-3 text-sm text-[#62736a] sm:grid-cols-2">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={16} className="shrink-0 text-[#ff7000]" />
                        {formatDate(appointment.appointment_date)}
                      </span>
                      <span className="flex items-center gap-2">
                        <Clock3 size={16} className="shrink-0 text-[#ff7000]" />
                        {appointment.slot_label}
                      </span>
                      <span className="flex items-center gap-2">
                        <MapPin size={16} className="shrink-0 text-[#ff7000]" />
                        {workshopName} Workshop
                      </span>
                      {appointment.service && (
                        <span className="font-bold text-[#193229]">From ${appointment.service.priceFrom.toFixed(2)}</span>
                      )}
                      {appointment.status === "RESCHEDULE_REQUESTED" && appointment.requested_date && appointment.requested_slot_key && (
                        <span className="rounded-lg bg-[rgba(255,112,0,0.08)] px-3 py-2 text-xs font-semibold text-[#ff7000] sm:col-span-2">
                          Requested: {formatDate(appointment.requested_date)} ({appointment.requested_slot_label}) — awaiting approval
                          {appointment.requested_reason && (
                            <span className="mt-1 block font-normal text-[#8a6a3a]">Your reason: {appointment.requested_reason}</span>
                          )}
                        </span>
                      )}
                      {(appointment.status === "REJECTED" || appointment.status === "CANCELLED") && appointment.admin_notes && (
                        <span className="rounded-lg bg-[#fae7e3] px-3 py-2 text-xs font-semibold text-[#b4574a] sm:col-span-2">
                          Reason: {appointment.admin_notes}
                        </span>
                      )}
                      {appointment.status === "COMPLETED" && appointment.review && (
                        <div
                          className={`rounded-lg px-3 py-2 text-xs sm:col-span-2 ${appointment.review.status === "REJECTED" ? "bg-[#fae7e3] text-[#b4574a]" : "bg-[rgba(255,112,0,0.08)] text-[#193229]"}`}
                        >
                          <div className="flex items-center gap-2">
                            <ReviewStars rating={appointment.review.rating} />
                            <span className="font-bold">
                              {appointment.review.status === "PENDING"
                                ? "Awaiting approval"
                                : appointment.review.status === "PUBLISHED"
                                  ? "Published"
                                  : appointment.review.status === "HIDDEN"
                                    ? "Not shown"
                                    : "Not approved"}
                            </span>
                          </div>
                          <p className="mt-1 font-normal">{appointment.review.review_text}</p>
                          {appointment.review.status === "REJECTED" && appointment.review.admin_notes && (
                            <p className="mt-1 font-semibold">Reason: {appointment.review.admin_notes}</p>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4ebe5] pt-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#87938c]">
                        <span className="h-2 w-2 rounded-full bg-[#ff7000]" /> {workshopName} Workshop
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setDetailsFor(appointment)} className={secondaryClass}>
                          <MoreHorizontal size={16} /> Details
                        </button>
                        {appointment.status === "CONFIRMED" && (
                          <button
                            type="button"
                            onClick={() => setRescheduleFor(appointment)}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#edf3ee] px-4 text-sm font-bold text-[#385549] transition hover:bg-[rgba(255,112,0,0.12)]"
                          >
                            <RefreshCw size={16} /> Reschedule
                          </button>
                        )}
                        {appointment.status === "COMPLETED" && !appointment.review && (
                          <button type="button" onClick={() => setReviewFor(appointment)} className={buttonClass}>
                            <Star size={16} /> Leave a review
                          </button>
                        )}
                        {appointment.status === "COMPLETED" && appointment.review?.status === "PENDING" && (
                          <>
                            <button type="button" onClick={() => setEditingReview(appointment)} className={secondaryClass}>
                              <Star size={16} /> Edit review
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingReviewId(appointment.review!.id)}
                              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#e8b9b3] px-4 text-sm font-bold text-[#b24f43] transition hover:bg-[#faeeec]"
                            >
                              <Trash2 size={16} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </PortalCard>
          ))}
        </div>
      )}

      {detailsFor && <DetailsModal appointment={detailsFor} onClose={() => setDetailsFor(null)} />}
      {rescheduleFor && <RescheduleModal appointment={rescheduleFor} onClose={() => setRescheduleFor(null)} />}
      {reviewFor && <ReviewModal mode="create" appointmentId={reviewFor.id} onClose={() => setReviewFor(null)} />}
      {editingReview?.review && (
        <ReviewModal
          mode="edit"
          reviewId={editingReview.review.id}
          initialRating={editingReview.review.rating}
          initialText={editingReview.review.review_text}
          onClose={() => setEditingReview(null)}
        />
      )}
      <ConfirmDialog
        open={!!deletingReviewId}
        title="Delete this review?"
        message="This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setDeletingReviewId(null)}
        onConfirm={() => {
          if (!deletingReviewId) return;
          const fd = new FormData();
          fd.set("reviewId", deletingReviewId);
          setDeletingReviewId(null);
          startTransition(() => {
            deleteReview(undefined, fd);
          });
        }}
      />
    </PortalShell>
  );
}

function DetailsModal({ appointment, onClose }: { appointment: CustomerAppointmentRecord; onClose: () => void }) {
  const { name: workshopName } = useWorkshopBranding();
  return (
    <Modal open onClose={onClose} title="Appointment details">
      <div className="space-y-4">
        <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
          <p className="font-bold text-[#193229]">{appointment.service?.title ?? "Service"}</p>
          <p className="mt-1 text-[#65756c]">
            {appointment.vehicle
              ? `${appointment.vehicle.make} ${appointment.vehicle.model} · ${appointment.vehicle.registration_number}`
              : "—"}
          </p>
          <p className="mt-3 flex items-center gap-2 font-bold text-[#193229]">
            <CalendarDays size={15} /> {formatDate(appointment.appointment_date)} <Clock3 size={15} className="ml-2" />{" "}
            {appointment.slot_label}
          </p>
          <p className="mt-2 flex items-center gap-2 text-[#65756c]">
            <MapPin size={15} /> {workshopName} Workshop
          </p>
          {appointment.service && <p className="mt-2 font-bold text-[#193229]">From ${appointment.service.priceFrom.toFixed(2)}</p>}
          <div className="mt-3">
            <StatusBadge status={appointment.status} />
          </div>
        </div>
        {appointment.customer_notes && (
          <div className="rounded-xl border border-[#e0e9e0] bg-white p-4 text-sm text-[#65756c]">
            <p className="mb-1 flex items-center gap-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">
              <StickyNote size={13} /> Your notes
            </p>
            {appointment.customer_notes}
          </div>
        )}
        {(appointment.status === "REJECTED" || appointment.status === "CANCELLED") && appointment.admin_notes && (
          <div className="rounded-xl border border-[#e8b9b3] bg-[#faeeec] p-4 text-sm text-[#b4574a]">
            <p className="mb-1 text-xs font-black tracking-[0.14em] uppercase">Reason</p>
            {appointment.admin_notes}
          </div>
        )}
        <button onClick={onClose} className={`${buttonClass} w-full`}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function RescheduleModal({ appointment, onClose }: { appointment: CustomerAppointmentRecord; onClose: () => void }) {
  const [date, setDate] = useState(appointment.appointment_date);
  const [availability, setAvailability] = useState<SlotAvailability | null>(null);
  const [slotsDate, setSlotsDate] = useState<string | null>(null);
  const [slotKey, setSlotKey] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getSlotsForBooking(date).then((data) => {
      setAvailability(data);
      setSlotsDate(date);
    });
  }, [date]);

  const loadingSlots = slotsDate !== date;

  function submit() {
    if (!slotKey) return;
    setPending(true);
    const fd = new FormData();
    fd.set("appointmentId", appointment.id);
    fd.set("newDate", date);
    fd.set("newSlotKey", slotKey);
    fd.set("reason", reason);
    startTransition(async () => {
      const result = await requestReschedule(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  return (
    <Modal open onClose={onClose} title="Request reschedule">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Your reschedule request has been sent. Our team will review it shortly.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
          <p className="text-sm text-[#65756c]">
            Currently:{" "}
            <span className="font-bold text-[#193229]">
              {formatDate(appointment.appointment_date)} ({appointment.slot_label})
            </span>
          </p>

          <label className="block text-sm font-bold">
            New date
            <input
              type="date"
              value={date}
              min={todayInMelbourne()}
              onChange={(e) => {
                setDate(e.target.value);
                setSlotKey(null);
              }}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
            />
          </label>

          <div>
            <span className="block text-sm font-bold">New time slot</span>
            <div className="mt-2 grid gap-2">
              {loadingSlots || !availability ? (
                <p className="text-sm text-[#65756c]">Loading slots...</p>
              ) : !availability.dayOpen ? (
                <p className="rounded-xl border border-[#e4ebe5] bg-[#f5f7f4] px-4 py-3 text-sm text-[#65756c]">
                  We&apos;re closed on {weekdayLabel(date)}s. Please choose another date.
                </p>
              ) : (
                availability.slots.map((slot) => (
                  <label
                    key={slot.key}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${!slot.available ? "cursor-not-allowed border-[#e4ebe5] bg-[#f5f7f4] text-[#a5b0a9]" : slotKey === slot.key ? "border-[#ff7000] bg-[rgba(255,112,0,0.08)]" : "border-[#dce6de] bg-white/60 hover:border-[#ff7000]/60"}`}
                  >
                    <span className="flex items-center gap-2">
                      {slot.label}
                      {slot.full && (
                        <span className="rounded-full bg-[rgba(178,79,74,0.12)] px-2 py-0.5 text-[10px] font-bold text-[#b24f43] uppercase">
                          Full
                        </span>
                      )}
                    </span>
                    <input
                      type="radio"
                      disabled={!slot.available}
                      checked={slotKey === slot.key}
                      onChange={() => setSlotKey(slot.key)}
                      className="h-4 w-4 accent-[#ff7000]"
                    />
                  </label>
                ))
              )}
            </div>
          </div>

          <label className="block text-sm font-bold">
            Reason <span className="font-normal text-[#89968e]">(optional)</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
            />
          </label>

          <button onClick={submit} disabled={pending || !slotKey} className={`${buttonClass} w-full`}>
            {pending ? "Submitting..." : "Submit request"}
          </button>
          <p className="text-center text-xs text-[#89968e]">Your current appointment stays confirmed until this request is approved.</p>
        </div>
      )}
    </Modal>
  );
}
