"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { Calendar, CalendarDays, CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPublicSlots, submitGuestBooking, type GuestBookingFormState } from "@/app/actions/guest-booking";
import type { SlotAvailability } from "@/lib/slots/dal";
import type { Service } from "@/types/content";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

const inputClass =
  "w-full rounded-[12px] border border-[rgba(16,37,31,0.16)] bg-[#f8e5bd]/70 px-4 py-3 text-[var(--charcoal)] placeholder:text-black/40 focus:border-[var(--charcoal)] focus:outline-none focus:ring-1 focus:ring-[var(--charcoal)]/35 transition";
const labelClass = "block text-sm font-semibold text-[var(--charcoal)] mb-2";

function weekdayLabel(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long" });
}

export function GuestBookingForm({ services }: { services: Service[] }) {
  const [state, formAction, pending] = useActionState<GuestBookingFormState, FormData>(submitGuestBooking, undefined);
  const [date, setDate] = useState(todayInMelbourne());
  const [availability, setAvailability] = useState<SlotAvailability | null>(null);
  const [slotsDate, setSlotsDate] = useState<string | null>(null);
  const [slotKey, setSlotKey] = useState<string | null>(null);
  const loadingSlots = slotsDate !== date;

  useEffect(() => {
    let cancelled = false;
    getPublicSlots(date).then((data) => {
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

  if (state?.success) {
    return (
      <div className="space-y-6 text-center">
        <CheckCircle2 className="mx-auto text-[var(--gold-bright,#2f8a55)]" size={44} />
        <h3 className="text-xl font-bold text-[var(--charcoal)]">Your booking request has been submitted</h3>
        <p className="text-sm text-black/60">Our team will review and confirm your appointment shortly.</p>

        {state.activationUrl ? (
          <div className="rounded-[16px] border border-[rgba(16,37,31,0.16)] bg-white/60 p-6 text-left">
            <p className="flex items-center gap-2 text-sm font-bold text-[var(--charcoal)]">
              <KeyRound size={16} className="text-[var(--gold)]" /> Set up your account
            </p>
            <p className="mt-2 text-sm text-black/60">
              We&apos;ve created an account for you so you can track this booking, and emailed you a link to set your password. You can also
              activate it right now below.
            </p>
            <Button href={state.activationUrl} className="mt-4 w-full gap-2">
              Activate my account
            </Button>
          </div>
        ) : (
          <p className="text-sm text-black/60">
            <Link href="/auth" className="font-semibold text-[var(--gold)] hover:underline">
              Log in to your account
            </Link>{" "}
            to track this booking.
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h3 className="mb-4 text-sm font-bold tracking-wide text-[var(--charcoal)] uppercase">Personal Information</h3>
        <div className="grid gap-4">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input type="text" name="name" placeholder="Your Full Name" required className={inputClass} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Email *</label>
              <input type="email" name="email" placeholder="your@email.com" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Phone Number *</label>
              <input type="tel" name="phone" placeholder="03XX-XXXXXXX" required className={inputClass} />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[rgba(201,148,35,0.1)] pt-6">
        <h3 className="mb-4 text-sm font-bold tracking-wide text-[var(--charcoal)] uppercase">Vehicle Information</h3>
        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Vehicle Make *</label>
              <input type="text" name="make" placeholder="e.g., Toyota, Honda" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Model *</label>
              <input type="text" name="model" placeholder="e.g., Civic, Corolla" required className={inputClass} />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Year *</label>
              <input type="number" name="year" placeholder="2023" min="1990" max="2099" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Fuel Type</label>
              <select name="fuelType" defaultValue="Petrol" className={inputClass}>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
                <option value="LPG">LPG</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Registration Number *</label>
              <input type="text" name="registrationNumber" placeholder="ABC-123" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Kilometers Driven</label>
              <input type="number" name="odometerReading" placeholder="e.g., 85000" min="0" step="100" className={inputClass} />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[rgba(201,148,35,0.1)] pt-6">
        <h3 className="mb-4 text-sm font-bold tracking-wide text-[var(--charcoal)] uppercase">Service Details</h3>
        <div className="grid gap-4">
          <div>
            <label className={labelClass}>Select Service *</label>
            <select name="serviceSlug" required defaultValue="" className={inputClass}>
              <option value="">Choose a service</option>
              {services.map((service) => (
                <option key={service.slug} value={service.slug}>
                  {service.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Preferred Date *</label>
            <input
              type="date"
              name="appointmentDate"
              required
              min={todayInMelbourne()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <span className={labelClass}>Preferred Time *</span>
            <div className="grid gap-2">
              {loadingSlots || !availability ? (
                <p className="text-sm text-black/50">Loading slots...</p>
              ) : !availability.dayOpen ? (
                <p className="rounded-[12px] border border-[rgba(16,37,31,0.1)] bg-black/5 px-4 py-3 text-sm text-black/50">
                  We&apos;re closed on {weekdayLabel(date)}s. Please choose another date.
                </p>
              ) : (
                availability.slots.map((slot) => (
                  <label
                    key={slot.key}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-sm font-semibold transition ${
                      !slot.available
                        ? "cursor-not-allowed border-[rgba(16,37,31,0.1)] bg-black/5 text-black/35"
                        : slotKey === slot.key
                          ? "border-[var(--charcoal)] bg-white/70 text-[var(--charcoal)]"
                          : "border-[rgba(16,37,31,0.16)] bg-[#f8e5bd]/70 text-[var(--charcoal)] hover:border-[var(--charcoal)]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CalendarDays size={16} /> {slot.label}
                      {slot.full && (
                        <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold text-[var(--charcoal)] uppercase">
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
                      className="h-4 w-4 accent-[var(--charcoal)]"
                    />
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Additional Notes</label>
            <textarea
              name="customerNotes"
              placeholder="Any additional information about your vehicle or service needs..."
              rows={4}
              className={`${inputClass} resize-none`}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-[rgba(201,148,35,0.1)] pt-6">
        <Button type="submit" disabled={pending || !slotKey} className="w-full gap-2 py-3 text-base">
          {pending ? "Submitting..." : "Confirm Booking"} <Calendar size={18} />
        </Button>
        {state?.error ? (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
        ) : null}
        <p className="mt-4 text-center text-xs text-black/50">Our team will review and confirm your appointment shortly.</p>
      </div>
    </form>
  );
}
