"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { BookAppointmentModal } from "@/components/customer/book-appointment-modal";
import type { VehicleRecord } from "@/lib/vehicles/dal";
import type { Service } from "@/types/content";

type BookingModalOptions = { initialNote?: string; initialServiceSlug?: string } | undefined;

type BookingModalContextValue = {
  open: (options?: BookingModalOptions) => void;
};

const BookingModalContext = createContext<BookingModalContextValue | null>(null);

export function useBookingModal() {
  const ctx = useContext(BookingModalContext);
  if (!ctx) throw new Error("useBookingModal must be used within BookingModalProvider");
  return ctx;
}

export function BookingModalProvider({
  children,
  vehicles,
  services
}: {
  children: ReactNode;
  vehicles: VehicleRecord[];
  services: Service[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<BookingModalOptions>();

  return (
    <BookingModalContext.Provider
      value={{
        open: (opts) => {
          setOptions(opts);
          setIsOpen(true);
        }
      }}
    >
      {children}
      {isOpen && (
        <BookAppointmentModal
          vehicles={vehicles}
          services={services}
          initialNote={options?.initialNote}
          initialServiceSlug={options?.initialServiceSlug}
          onClose={() => setIsOpen(false)}
        />
      )}
    </BookingModalContext.Provider>
  );
}
