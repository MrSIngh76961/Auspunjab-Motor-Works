import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";

export type QuickBookingRecord = {
  id: string;
  name: string;
  phone: string;
  service_hint: string | null;
  preferred_date: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

export const getAllQuickBookings = cache(async (): Promise<QuickBookingRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("quick_bookings")
    .select("id, name, phone, service_hint, preferred_date, status, admin_notes, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
});
