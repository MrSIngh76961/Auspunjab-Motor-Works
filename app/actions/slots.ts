"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminSection, verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { getSlotStatusForDateAdmin, getAppointmentCountsForMonth, getAllSlotDefsAdmin, type AdminSlotStatus } from "@/lib/slots/dal";

export type SlotFormState = { error?: string; success?: boolean } | undefined;

export async function getSlotsForDate(date: string): Promise<AdminSlotStatus[]> {
  await verifyAdminSection("calendar");
  return getSlotStatusForDateAdmin(date);
}

export async function getMonthAppointmentCounts(year: number, month: number): Promise<Record<string, number>> {
  await verifyAdminSection("calendar");
  return getAppointmentCountsForMonth(year, month);
}

export async function blockSlot(_state: SlotFormState, formData: FormData): Promise<SlotFormState> {
  await verifyAdminAction("calendar", "create");
  const slotDate = String(formData.get("slotDate") ?? "");
  const slotKey = String(formData.get("slotKey") ?? "");

  if (!slotDate) return { error: "Missing date." };
  if (!(await getAllSlotDefsAdmin()).some((s) => s.key === slotKey)) return { error: "Invalid slot." };

  const supabase = createServiceClient();
  const { error } = await supabase.from("slot_blocks").insert({ slot_date: slotDate, slot_key: slotKey });
  if (error) return { error: "Could not block the slot. Please try again." };

  return { success: true };
}

export async function unblockSlot(_state: SlotFormState, formData: FormData): Promise<SlotFormState> {
  await verifyAdminAction("calendar", "delete");
  const slotDate = String(formData.get("slotDate") ?? "");
  const slotKey = String(formData.get("slotKey") ?? "");

  if (!slotDate) return { error: "Missing date." };

  const supabase = createServiceClient();
  const { error } = await supabase.from("slot_blocks").delete().eq("slot_date", slotDate).eq("slot_key", slotKey);
  if (error) return { error: "Could not unblock the slot. Please try again." };

  return { success: true };
}

function slugifyKey(label: string) {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "slot"
  );
}

function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart.slice(0, 5) < bEnd.slice(0, 5) && bStart.slice(0, 5) < aEnd.slice(0, 5);
}

async function uniqueSlotKey(supabase: ReturnType<typeof createServiceClient>, label: string) {
  const base = slugifyKey(label);
  const { data: existing } = await supabase.from("slot_defs").select("key");
  const taken = new Set((existing ?? []).map((row) => row.key));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}_${n}`)) n++;
  return `${base}_${n}`;
}

export async function addSlotDef(_state: SlotFormState, formData: FormData): Promise<SlotFormState> {
  await verifyAdminAction("settings", "create");

  const label = String(formData.get("label") ?? "").trim();
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");

  if (label.length < 2) return { error: "Enter a slot name." };
  if (!startTime || !endTime || startTime >= endTime) return { error: "Enter a start time before the end time." };

  const supabase = createServiceClient();

  const { data: activeSlots } = await supabase.from("slot_defs").select("key, start_time, end_time").eq("is_active", true);
  if ((activeSlots ?? []).some((s) => timesOverlap(startTime, endTime, s.start_time, s.end_time))) {
    return { error: "This time range overlaps an existing active slot." };
  }

  const key = await uniqueSlotKey(supabase, label);
  const { error } = await supabase.from("slot_defs").insert({ key, label, start_time: startTime, end_time: endTime });
  if (error) return { error: "Could not add the slot. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function updateSlotDef(_state: SlotFormState, formData: FormData): Promise<SlotFormState> {
  await verifyAdminAction("settings", "update");

  const key = String(formData.get("key") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");

  if (!key) return { error: "Missing slot." };
  if (label.length < 2) return { error: "Enter a slot name." };
  if (!startTime || !endTime || startTime >= endTime) return { error: "Enter a start time before the end time." };

  const supabase = createServiceClient();

  const { data: activeSlots } = await supabase.from("slot_defs").select("key, start_time, end_time").eq("is_active", true).neq("key", key);
  if ((activeSlots ?? []).some((s) => timesOverlap(startTime, endTime, s.start_time, s.end_time))) {
    return { error: "This time range overlaps an existing active slot." };
  }

  const { error } = await supabase.from("slot_defs").update({ label, start_time: startTime, end_time: endTime }).eq("key", key);
  if (error) return { error: "Could not update the slot. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function toggleSlotDefActive(_state: SlotFormState, formData: FormData): Promise<SlotFormState> {
  await verifyAdminAction("settings", "update");

  const key = String(formData.get("key") ?? "");
  if (!key) return { error: "Missing slot." };

  const supabase = createServiceClient();
  const { data: slot } = await supabase.from("slot_defs").select("key, start_time, end_time, is_active").eq("key", key).maybeSingle();
  if (!slot) return { error: "Slot not found." };

  const nextActive = !slot.is_active;

  if (nextActive) {
    const { data: activeSlots } = await supabase
      .from("slot_defs")
      .select("key, start_time, end_time")
      .eq("is_active", true)
      .neq("key", key);
    if ((activeSlots ?? []).some((s) => timesOverlap(slot.start_time, slot.end_time, s.start_time, s.end_time))) {
      return { error: "Can't enable this slot — its time range overlaps an existing active slot." };
    }
  }

  const { error } = await supabase.from("slot_defs").update({ is_active: nextActive }).eq("key", key);
  if (error) return { error: "Could not update the slot. Please try again." };

  revalidatePath("/admin/settings");
  return { success: true };
}
