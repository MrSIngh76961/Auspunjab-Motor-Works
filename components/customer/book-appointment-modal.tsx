"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { CalendarDays, CarFront } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { createAppointment, getSlotsForBooking, type AppointmentFormState } from "@/app/actions/appointments";
import type { SlotAvailability } from "@/lib/slots/dal";
import type { VehicleRecord } from "@/lib/vehicles/dal";
import type { Service } from "@/types/content";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60 disabled:hover:translate-y-0";

function weekdayLabel(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long" });
}

export function BookAppointmentModal({
  vehicles,
  services,
  initialNote,
  initialServiceSlug,
  onClose
}: {
  vehicles: VehicleRecord[];
  services: Service[];
  initialNote?: string;
  initialServiceSlug?: string;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<AppointmentFormState, FormData>(createAppointment, undefined);
  const [date, setDate] = useState(todayInMelbourne());
  const [availability, setAvailability] = useState<SlotAvailability | null>(null);
  const [slotsDate, setSlotsDate] = useState<string | null>(null);
  const [slotKey, setSlotKey] = useState<string | null>(null);
  const loadingSlots = slotsDate !== date;

  useEffect(() => {
    let cancelled = false;
    getSlotsForBooking(date).then((data) => {
      if (cancelled) return;
      setAvailability(data);
      setSlotsDate(date);
      setSlotKey((prev) => (prev && data.slots.some((s) => s.key === prev && s.available) ? prev : null));
    });
    return () => {
      cancelled = true;
    };
  }, [date]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slotKey) return;
    const formData = new FormData(event.currentTarget);
    formData.set("slotKey", slotKey);
    startTransition(() => formAction(formData));
  }

  return (
    <Modal open onClose={onClose} title="Book a service">
      {state?.success ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Your appointment request has been submitted. Our team will review and confirm shortly.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="space-y-5 text-center">
          <CarFront size={32} className="mx-auto text-[#ff7000]" />
          <p className="text-sm text-[#65756c]">Add a vehicle to your garage before booking a service.</p>
          <Link href="/account/vehicles" onClick={onClose} className={`${buttonClass} w-full`}>
            Add a vehicle
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {state?.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
          ) : null}

          <label className="block text-sm font-bold">
            Vehicle
            <select
              name="vehicleId"
              required
              defaultValue={vehicles.find((v) => v.is_primary)?.id ?? vehicles[0].id}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} &middot; {v.registration_number}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-bold">
            Service
            <select
              name="serviceSlug"
              required
              defaultValue={initialServiceSlug ?? services[0]?.slug}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            >
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title} &middot; from ${s.priceFrom}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-bold">
            Date
            <input
              name="appointmentDate"
              type="date"
              required
              min={todayInMelbourne()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>

          <div>
            <span className="block text-sm font-bold">Time slot</span>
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
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      !slot.available
                        ? "cursor-not-allowed border-[#e4ebe5] bg-[#f5f7f4] text-[#a5b0a9]"
                        : slotKey === slot.key
                          ? "border-[#ff7000] bg-[rgba(255,112,0,0.08)] text-[#193229]"
                          : "border-[#dce6de] bg-white/60 text-[#193229] hover:border-[#ff7000]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CalendarDays size={16} /> {slot.label}
                      {slot.full && (
                        <span className="rounded-full bg-[rgba(178,79,74,0.12)] px-2 py-0.5 text-[10px] font-bold text-[#b24f43] uppercase">
                          Full
                        </span>
                      )}
                    </span>
                    <input
                      type="radio"
                      name="slotKeyRadio"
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
            Notes <span className="font-normal text-[#89968e]">(optional)</span>
            <textarea
              name="customerNotes"
              rows={2}
              defaultValue={initialNote}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>

          <button type="submit" disabled={pending || !slotKey} className={`${buttonClass} w-full`}>
            {pending ? "Submitting..." : "Request appointment"}
          </button>
          <p className="text-center text-xs text-[#89968e]">Your request will be reviewed by our team before it&apos;s confirmed.</p>
        </form>
      )}
    </Modal>
  );
}
