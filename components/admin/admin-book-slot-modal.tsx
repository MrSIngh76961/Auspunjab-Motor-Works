"use client";

import { startTransition, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { getSlotsForDate } from "@/app/actions/slots";
import { createAdminAppointment } from "@/app/actions/appointments-admin";
import { todayInMelbourne } from "@/lib/datetime/melbourne";
import type { AdminSlotStatus } from "@/lib/slots/dal";

export type AdminServiceOption = {
  id: string;
  title: string;
  price?: number;
};

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[#d8e3d9] bg-white px-3.5 py-2.5 text-sm font-normal text-[#17342b] outline-none focus:border-[#ff7000]";
const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60";

export function AdminBookSlotModal({
  initialDate,
  initialSlotKey,
  serviceOptions,
  prefill,
  onClose,
  onBooked
}: {
  initialDate: string;
  initialSlotKey?: string;
  serviceOptions: AdminServiceOption[];
  prefill?: {
    name?: string;
    phone?: string;
    serviceHint?: string;
    quickBookingId?: string;
  };
  onClose: () => void;
  onBooked?: () => void;
}) {
  const minDate = todayInMelbourne();
  const [date, setDate] = useState(initialDate >= minDate ? initialDate : minDate);
  const [slots, setSlots] = useState<AdminSlotStatus[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotKey, setSlotKey] = useState(initialSlotKey ?? "");

  const matchedService = prefill?.serviceHint
    ? serviceOptions.find((s) => s.title.toLowerCase().includes(prefill.serviceHint!.toLowerCase()))
    : undefined;

  const [serviceId, setServiceId] = useState(matchedService?.id ?? serviceOptions[0]?.id ?? "");
  const [name, setName] = useState(prefill?.name ?? "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(prefill?.phone ?? "");
  const [rego, setRego] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [fuelType, setFuelType] = useState("Petrol");
  const [notes, setNotes] = useState("");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingSlots(true);
    getSlotsForDate(date).then((data) => {
      if (cancelled) return;
      setSlots(data);
      setLoadingSlots(false);
      setSlotKey((prev) => {
        const isValid = (k: string) =>
          data.some((s) => s.key === k && !s.outsideHours && !s.blocked && s.appointments.length < s.capacity);
        if (prev && isValid(prev)) return prev;
        if (initialSlotKey && isValid(initialSlotKey)) return initialSlotKey;
        const firstOpen = data.find((s) => !s.outsideHours && !s.blocked && s.appointments.length < s.capacity);
        return firstOpen?.key ?? "";
      });
    });
    return () => {
      cancelled = true;
    };
  }, [date, initialSlotKey]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotKey) {
      setError("Please select an available time slot.");
      return;
    }
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("appointmentDate", date);
    fd.set("slotKey", slotKey);
    fd.set("serviceId", serviceId);
    fd.set("name", name);
    fd.set("email", email);
    fd.set("phone", phone);
    fd.set("registrationNumber", rego);
    fd.set("make", make);
    fd.set("model", model);
    fd.set("year", year);
    fd.set("fuelType", fuelType);
    if (notes.trim()) fd.set("notes", notes.trim());
    if (prefill?.quickBookingId) fd.set("quickBookingId", prefill.quickBookingId);

    startTransition(async () => {
      const result = await createAdminAppointment(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else {
        setDone(true);
        onBooked?.();
      }
    });
  }

  return (
    <Modal open onClose={onClose} title="Create Booking" maxWidth="max-w-2xl">
      {done ? (
        <div className="space-y-4 py-4 text-center">
          <CheckCircle2 className="mx-auto text-[#2f8a55]" size={40} />
          <p className="text-base font-bold text-[#17342b]">Booking confirmed and added to the calendar.</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-bold text-[#17342b]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={13} /> Date
              </span>
              <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} required className={fieldClass} />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Service
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} required className={fieldClass}>
                {serviceOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#17342b]">
              <Clock size={13} /> Time Slot
            </p>
            {loadingSlots ? (
              <p className="text-xs text-[#65756c]">Loading available slots...</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {slots.map((slot) => {
                  const available = !slot.outsideHours && !slot.blocked && slot.appointments.length < slot.capacity;
                  const active = slotKey === slot.key;
                  return (
                    <button
                      key={slot.key}
                      type="button"
                      disabled={!available}
                      onClick={() => setSlotKey(slot.key)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        active
                          ? "border-[#ff7000] bg-[#193b2e] text-[var(--gold)]"
                          : available
                            ? "border-[#d8e3d9] bg-white text-[#17342b] hover:border-[#ff7000]"
                            : "cursor-not-allowed border-[#e5ece5] bg-[#f5f8f3] text-[#9aa8a0]"
                      }`}
                    >
                      <span className="block">{slot.label}</span>
                      <span className="mt-0.5 block text-[10px] font-semibold opacity-75">
                        {slot.outsideHours
                          ? "Closed"
                          : slot.blocked
                            ? "Blocked"
                            : slot.appointments.length >= slot.capacity
                              ? "Full"
                              : "Available"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-bold text-[#17342b]">
              Customer name
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name" className={fieldClass} />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="customer@example.com"
                className={fieldClass}
              />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Phone
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="04xx xxx xxx" className={fieldClass} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <label className="block text-xs font-bold text-[#17342b]">
              Rego
              <input type="text" value={rego} onChange={(e) => setRego(e.target.value)} required placeholder="ABC123" className={fieldClass} />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Make
              <input type="text" value={make} onChange={(e) => setMake(e.target.value)} required placeholder="Toyota" className={fieldClass} />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Model
              <input type="text" value={model} onChange={(e) => setModel(e.target.value)} required placeholder="Camry" className={fieldClass} />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Year
              <input
                type="number"
                min={1990}
                max={2099}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                className={fieldClass}
              />
            </label>
            <label className="block text-xs font-bold text-[#17342b]">
              Fuel
              <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className={fieldClass}>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
                <option value="LPG">LPG</option>
                <option value="Other">Other</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-bold text-[#17342b]">
            Notes <span className="font-normal text-[#89968e]">(optional)</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any booking notes or special requests"
              className={fieldClass}
            />
          </label>

          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} disabled={pending} className={secondaryClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending || !slotKey || !serviceId} className={buttonClass}>
              {pending ? "Creating booking..." : "Confirm & create booking"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
