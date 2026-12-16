import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import { ACTIVE_APPOINTMENT_STATUSES, SLOT_CAPACITY, type SlotKey } from "@/lib/slots/constants";
import { getWorkingHours } from "@/lib/settings/dal";

/**
 * How many active appointments already occupy this date+slot. Not cached — callers use this for a
 * fresh capacity check right before writing (booking, reschedule), and `excludeAppointmentId` lets a
 * reschedule ignore the very appointment being moved when it's already sitting in that slot.
 */
export async function countActiveAppointments(date: string, slotKey: string, excludeAppointmentId?: string): Promise<number> {
  const supabase = createServiceClient();
  let query = supabase
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .eq("appointment_date", date)
    .eq("slot_key", slotKey)
    .in("status", ACTIVE_APPOINTMENT_STATUSES);
  if (excludeAppointmentId) query = query.neq("id", excludeAppointmentId);
  const { count } = await query;
  return count ?? 0;
}

export type SlotDef = {
  key: SlotKey;
  label: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
};

/** Active slot definitions, ordered by start time. Used everywhere availability is computed. */
export const getSlotDefs = cache(async (): Promise<SlotDef[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("slot_defs")
    .select("key, label, start_time, end_time, is_active")
    .eq("is_active", true)
    .order("start_time", { ascending: true });
  return data ?? [];
});

/** All slot definitions (active + disabled), ordered by start time. Admin settings UI only. */
export const getAllSlotDefsAdmin = cache(async (): Promise<SlotDef[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("slot_defs")
    .select("key, label, start_time, end_time, is_active")
    .order("start_time", { ascending: true });
  return data ?? [];
});

export function resolveSlotLabel(defs: SlotDef[], key: string) {
  return defs.find((d) => d.key === key)?.label ?? key;
}

export async function getSlotLabel(key: string) {
  return resolveSlotLabel(await getAllSlotDefsAdmin(), key);
}

/** Day-of-week: 0 = Sunday .. 6 = Saturday, matching JS Date.getDay(). */
function dayOfWeek(date: string) {
  return new Date(`${date}T00:00:00`).getDay();
}

export async function isSlotWithinWorkingHours(date: string, slotKey: SlotKey): Promise<boolean> {
  const [hours, defs] = await Promise.all([getWorkingHours(), getAllSlotDefsAdmin()]);
  const today = hours.find((h) => h.day_of_week === dayOfWeek(date));
  if (!today || !today.is_open) return false;

  const slot = defs.find((s) => s.key === slotKey);
  if (!slot) return false;

  return slot.start_time.slice(0, 5) >= today.open_time.slice(0, 5) && slot.end_time.slice(0, 5) <= today.close_time.slice(0, 5);
}

/** Whether the workshop is open at all on this date, independent of any specific slot. */
export async function isDayOpen(date: string): Promise<boolean> {
  const hours = await getWorkingHours();
  const today = hours.find((h) => h.day_of_week === dayOfWeek(date));
  return !!today?.is_open;
}

export type TimeSlot = {
  key: SlotKey;
  label: string;
  available: boolean;
  /** True specifically when the only reason it's unavailable is that it hit SLOT_CAPACITY (vs. blocked/closed). */
  full: boolean;
};

export type SlotAvailability = {
  /** False when the workshop is closed all day per Working Hours (distinct from a slot being individually blocked/booked). */
  dayOpen: boolean;
  slots: TimeSlot[];
};

export type AdminSlotStatus = {
  key: SlotKey;
  label: string;
  blocked: boolean;
  outsideHours: boolean;
  capacity: number;
  appointments: { id: string; status: string; customerName: string; serviceTitle: string }[];
};

/** Customer-facing: which active slots are bookable on this date. */
export const getAvailableSlots = cache(async (date: string): Promise<SlotAvailability> => {
  const supabase = createServiceClient();

  const [{ data: blocks }, { data: appts }, defs, dayOpen] = await Promise.all([
    supabase.from("slot_blocks").select("slot_key").eq("slot_date", date),
    supabase.from("appointments").select("slot_key").eq("appointment_date", date).in("status", ACTIVE_APPOINTMENT_STATUSES),
    getSlotDefs(),
    isDayOpen(date)
  ]);

  const blockedKeys = new Set((blocks ?? []).map((b) => b.slot_key));
  const countsBySlot = new Map<string, number>();
  for (const a of appts ?? []) {
    countsBySlot.set(a.slot_key, (countsBySlot.get(a.slot_key) ?? 0) + 1);
  }

  const results: TimeSlot[] = [];
  for (const slot of defs) {
    const withinHours = await isSlotWithinWorkingHours(date, slot.key);
    const full = (countsBySlot.get(slot.key) ?? 0) >= SLOT_CAPACITY;
    results.push({
      key: slot.key,
      label: slot.label,
      available: withinHours && !blockedKeys.has(slot.key) && !full,
      full: withinHours && !blockedKeys.has(slot.key) && full
    });
  }
  return { dayOpen, slots: results };
});

/** Admin-facing: full status per active slot for a date, including every appointment occupying it. */
export const getSlotStatusForDateAdmin = cache(async (date: string): Promise<AdminSlotStatus[]> => {
  const supabase = createServiceClient();

  const [{ data: blocks }, { data: appts }, defs] = await Promise.all([
    supabase.from("slot_blocks").select("slot_key").eq("slot_date", date),
    supabase
      .from("appointments")
      .select("id, slot_key, status, users(name), services(title)")
      .eq("appointment_date", date)
      .in("status", ACTIVE_APPOINTMENT_STATUSES),
    getSlotDefs()
  ]);

  const blockedKeys = new Set((blocks ?? []).map((b) => b.slot_key));
  const apptsBySlot = new Map<string, AdminSlotStatus["appointments"]>();
  for (const a of appts ?? []) {
    const entry = {
      id: a.id,
      status: a.status,
      customerName: (a.users as unknown as { name: string } | null)?.name ?? "Unknown",
      serviceTitle: (a.services as unknown as { title: string } | null)?.title ?? "Unknown"
    };
    const list = apptsBySlot.get(a.slot_key);
    if (list) list.push(entry);
    else apptsBySlot.set(a.slot_key, [entry]);
  }

  const results: AdminSlotStatus[] = [];
  for (const slot of defs) {
    const withinHours = await isSlotWithinWorkingHours(date, slot.key);
    results.push({
      key: slot.key,
      label: slot.label,
      blocked: blockedKeys.has(slot.key),
      outsideHours: !withinHours,
      capacity: SLOT_CAPACITY,
      appointments: apptsBySlot.get(slot.key) ?? []
    });
  }
  return results;
});

/** Admin-facing: how many active appointments exist per date in a range (for calendar-grid badges). */
export const getAppointmentCountsForMonth = cache(async (year: number, month: number): Promise<Record<string, number>> => {
  const supabase = createServiceClient();
  const start = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endDate = new Date(year, month + 1, 0).getDate();
  const end = `${year}-${String(month + 1).padStart(2, "0")}-${String(endDate).padStart(2, "0")}`;

  const { data } = await supabase
    .from("appointments")
    .select("appointment_date")
    .gte("appointment_date", start)
    .lte("appointment_date", end)
    .in("status", ACTIVE_APPOINTMENT_STATUSES);

  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    counts[row.appointment_date] = (counts[row.appointment_date] ?? 0) + 1;
  }
  return counts;
});
