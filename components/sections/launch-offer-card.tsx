"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { QuickBookingForm } from "@/components/sections/quick-booking-form";

export function LaunchOfferCard() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="animate-float relative">
        <div className="absolute -top-4 -right-4 z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-[var(--gold)] text-center text-[#111] shadow-[0_15px_50px_rgba(255,112,0,0.5)] animate-badge-wobble sm:-top-8 sm:-right-8 sm:h-24 sm:w-24">
          <span className="text-base leading-none font-black sm:text-2xl">100%</span>
          <span className="mt-1 text-[7px] leading-none font-black tracking-wide sm:text-[9px]">GENUINE PARTS</span>
        </div>

        <div className="animate-border-pulse rounded-[24px] border border-white/20 bg-black/40 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-md sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-black tracking-[0.2em] text-[var(--gold)] sm:text-[11px]">✦ PRECISION AUTOMOTIVE CARE</span>
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--gold)] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--gold)]" />
            </span>
          </div>

          <p className="font-display mt-6 text-4xl leading-[0.85] tracking-[-0.03em] text-white sm:text-6xl md:text-7xl">
            <span className="text-[var(--gold)]">PRO</span> CARE
          </p>

          <p className="mt-4 max-w-[300px] text-sm leading-relaxed text-white/80">
            Dealer-level diagnostics, genuine OEM-grade parts, and transparent upfront quotes—backed by our workmanship guarantee.
          </p>

          <Link
            href="/book"
            className="mt-8 flex w-full items-center justify-center rounded-[12px] bg-[var(--gold)] px-6 py-3 text-center text-sm font-black text-white uppercase transition duration-300 hover:-translate-y-0.5 hover:bg-[#e05e00] hover:shadow-[0_12px_40px_rgba(255,112,0,0.38)]"
          >
            Book your service →
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick booking"
        title="Quick booking"
        className="fixed right-6 bottom-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gold)] text-white shadow-[0_15px_40px_rgba(255,112,0,0.45)] transition duration-300 hover:-translate-y-1 hover:bg-[#e05e00]"
      >
        <CalendarClock size={24} />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Quick Booking">
        <p className="mb-4 text-sm text-[#65756c]">Get your vehicle serviced today</p>
        <QuickBookingForm />
        <p className="mt-5 text-center text-xs text-[#89968e]">We&apos;ll confirm your booking within 2 hours</p>
      </Modal>
    </>
  );
}
