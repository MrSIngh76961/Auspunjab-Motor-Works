"use client";

import { createContext, useContext, type ReactNode } from "react";

export type WorkshopBranding = {
  name: string;
  logoUrl: string | null;
  phone: string;
  landline: string | null;
  email: string;
  address: string;
  website: string | null;
  hours: string;
  isOpen: boolean;
  todayHours: string;
  bankAccountName: string | null;
  bankBsb: string | null;
  bankAccountNumber: string | null;
};

const DEFAULT_BRANDING: WorkshopBranding = {
  name: "AUS PUNJAB MOTOR WORKS",
  logoUrl: null,
  phone: "",
  landline: null,
  email: "",
  address: "",
  website: null,
  hours: "",
  isOpen: false,
  todayHours: "",
  bankAccountName: null,
  bankBsb: null,
  bankAccountNumber: null
};

const WorkshopBrandingContext = createContext<WorkshopBranding>(DEFAULT_BRANDING);

export function WorkshopBrandingProvider({ branding, children }: { branding: WorkshopBranding; children: ReactNode }) {
  return <WorkshopBrandingContext.Provider value={branding}>{children}</WorkshopBrandingContext.Provider>;
}

export function useWorkshopBranding() {
  return useContext(WorkshopBrandingContext);
}
