"use client";

import { startTransition, useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitQuickBooking, type QuickBookingFormState } from "@/app/actions/guest-booking";

const fieldClass =
  "w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]";

export function QuickBookingForm() {
  const [state, formAction, pending] = useActionState<QuickBookingFormState, FormData>(submitQuickBooking, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (state?.success) {
    return (
      <div className="space-y-3 py-6 text-center">
        <CheckCircle2 className="mx-auto text-[#ff7000]" size={36} />
        <p className="font-bold text-[#193229]">Thanks! We&apos;ll call you shortly to confirm.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {state?.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
      ) : null}

      <label className="block text-sm font-bold text-[#193229]">
        Name
        <input type="text" name="name" placeholder="Your Name" required className={`mt-2 ${fieldClass}`} />
      </label>

      <label className="block text-sm font-bold text-[#193229]">
        Phone
        <input type="tel" name="phone" placeholder="Phone Number" required className={`mt-2 ${fieldClass}`} />
      </label>

      <label className="block text-sm font-bold text-[#193229]">
        Service
        <select name="serviceHint" defaultValue="" className={`mt-2 ${fieldClass}`}>
          <option value="">Select Service</option>
          <option value="Logbook Servicing">Logbook Servicing</option>
          <option value="Brakes & Safety">Brakes & Safety</option>
          <option value="Engine Diagnostics">Engine Diagnostics</option>
          <option value="Suspension & Steering">Suspension & Steering</option>
          <option value="Air Conditioning">Air Conditioning</option>
        </select>
      </label>

      <label className="block text-sm font-bold text-[#193229]">
        Preferred date <span className="font-normal text-[#89968e]">(optional)</span>
        <input type="date" name="preferredDate" className={`mt-2 ${fieldClass}`} />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {pending ? "Submitting..." : "Book Now"}
      </button>
    </form>
  );
}
