import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import { siteConfig } from "@/lib/constants/site";
import { melbourneNowParts } from "@/lib/datetime/melbourne";

export const WORKSHOP_LOGO_BUCKET = "workshop-images";

export type WorkshopProfile = {
  name: string;
  logo_path: string | null;
  logoUrl: string | null;
  phone: string | null;
  landline: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  description: string | null;
  bank_account_name: string | null;
  bank_bsb: string | null;
  bank_account_number: string | null;
};

export const getWorkshopProfile = cache(async (): Promise<WorkshopProfile> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("workshop_settings")
    .select("name, logo_path, phone, landline, email, address, website, description, bank_account_name, bank_bsb, bank_account_number")
    .eq("id", 1)
    .single();

  return {
    name: data?.name ?? "AUSPUNJAB MOTOR WORKS",
    logo_path: data?.logo_path ?? null,
    logoUrl: data?.logo_path ? supabase.storage.from(WORKSHOP_LOGO_BUCKET).getPublicUrl(data.logo_path).data.publicUrl : null,
    phone: data?.phone ?? null,
    landline: data?.landline ?? null,
    email: data?.email ?? null,
    address: data?.address ?? null,
    website: data?.website ?? null,
    description: data?.description ?? null,
    bank_account_name: data?.bank_account_name ?? null,
    bank_bsb: data?.bank_bsb ?? null,
    bank_account_number: data?.bank_account_number ?? null
  };
});

export type SiteContact = { phone: string; landline: string | null; email: string; address: string; website: string | null };

/** Contact details shown across the site, falling back to the built-in defaults for any field the admin hasn't set yet. */
export const getSiteContact = cache(async (): Promise<SiteContact> => {
  const profile = await getWorkshopProfile();
  return {
    phone: profile.phone || siteConfig.phone,
    landline: profile.landline,
    email: profile.email || siteConfig.email,
    address: profile.address || siteConfig.address,
    website: profile.website
  };
});

export type WorkingHoursRow = {
  day_of_week: number;
  is_open: boolean;
  open_time: string;
  close_time: string;
};

export const getWorkingHours = cache(async (): Promise<WorkingHoursRow[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("working_hours")
    .select("day_of_week, is_open, open_time, close_time")
    .order("day_of_week", { ascending: true });
  return data ?? [];
});

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday..Sunday, matching JS Date.getDay() day_of_week values
const DAY_ABBR: Record<number, string> = { 0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat" };

function formatTime12h(time: string) {
  const [hStr, mStr] = time.slice(0, 5).split(":");
  const hour = parseInt(hStr, 10);
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return mStr === "00" ? `${hour12} ${period}` : `${hour12}:${mStr} ${period}`;
}

/** A readable weekly hours string, e.g. "Mon - Fri: 8:30 AM - 5:30 PM, Sat: 9 AM - 3 PM, Sun: Closed", with consecutive days sharing the same hours grouped into one range. */
export const getWorkingHoursSummary = cache(async (): Promise<string> => {
  const hours = await getWorkingHours();
  const byDay = new Map(hours.map((h) => [h.day_of_week, h]));

  const dayText = (day: number) => {
    const row = byDay.get(day);
    if (!row || !row.is_open) return "Closed";
    return `${formatTime12h(row.open_time)} - ${formatTime12h(row.close_time)}`;
  };

  const segments: { days: number[]; text: string }[] = [];
  for (const day of WEEK_ORDER) {
    const text = dayText(day);
    const last = segments[segments.length - 1];
    if (last && last.text === text) last.days.push(day);
    else segments.push({ days: [day], text });
  }

  return segments
    .map((segment) => {
      const label =
        segment.days.length > 1
          ? `${DAY_ABBR[segment.days[0]]} - ${DAY_ABBR[segment.days[segment.days.length - 1]]}`
          : DAY_ABBR[segment.days[0]];
      return `${label}: ${segment.text}`;
    })
    .join(", ");
});

export type TodayWorkshopStatus = { isOpen: boolean; todayHours: string };

/** Whether the workshop is open right now, based on today's row in working_hours and the current time in Melbourne (where the workshop actually is -- not the server's own clock/timezone). */
export const getTodayWorkshopStatus = cache(async (): Promise<TodayWorkshopStatus> => {
  const hours = await getWorkingHours();
  const { dayOfWeek, minutesSinceMidnight } = melbourneNowParts();
  const row = hours.find((h) => h.day_of_week === dayOfWeek);

  if (!row || !row.is_open) return { isOpen: false, todayHours: "Closed today" };

  const [openHour, openMinute] = row.open_time.slice(0, 5).split(":").map(Number);
  const [closeHour, closeMinute] = row.close_time.slice(0, 5).split(":").map(Number);
  const isOpen = minutesSinceMidnight >= openHour * 60 + openMinute && minutesSinceMidnight < closeHour * 60 + closeMinute;

  return { isOpen, todayHours: `Today: ${formatTime12h(row.open_time)} - ${formatTime12h(row.close_time)}` };
});

export type NotificationKey =
  | "booking_request_received"
  | "appointment_confirmed"
  | "appointment_rejected"
  | "appointment_cancelled"
  | "appointment_rescheduled"
  | "service_completed"
  | "invoice_generated"
  | "quotation_generated"
  | "payment_receipt"
  | "account_activation"
  | "invoice_overdue_reminder";

export type NotificationSettings = Record<NotificationKey, boolean>;

export const NOTIFICATION_KEYS: NotificationKey[] = [
  "booking_request_received",
  "appointment_confirmed",
  "appointment_rejected",
  "appointment_cancelled",
  "appointment_rescheduled",
  "service_completed",
  "invoice_generated",
  "quotation_generated",
  "payment_receipt",
  "account_activation",
  "invoice_overdue_reminder"
];

export const getNotificationSettings = cache(async (): Promise<NotificationSettings> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("notification_settings").select(NOTIFICATION_KEYS.join(", ")).eq("id", 1).single();

  const row = (data ?? {}) as Partial<NotificationSettings>;
  return Object.fromEntries(NOTIFICATION_KEYS.map((key) => [key, row[key] !== false])) as NotificationSettings;
});

export async function isNotificationEnabled(key: NotificationKey): Promise<boolean> {
  const settings = await getNotificationSettings();
  return settings[key];
}

const NOTIFICATION_INAPP_COLUMNS = NOTIFICATION_KEYS.map((key) => `${key}_inapp`);

export const getNotificationInAppSettings = cache(async (): Promise<NotificationSettings> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("notification_settings").select(NOTIFICATION_INAPP_COLUMNS.join(", ")).eq("id", 1).single();

  const row = (data ?? {}) as Record<string, boolean | undefined>;
  return Object.fromEntries(NOTIFICATION_KEYS.map((key) => [key, row[`${key}_inapp`] !== false])) as NotificationSettings;
});

export async function isInAppNotificationEnabled(key: NotificationKey): Promise<boolean> {
  const settings = await getNotificationInAppSettings();
  return settings[key];
}

export type AdminNotificationKey =
  | "new_booking_request"
  | "quick_booking_lead"
  | "customer_reschedule_request"
  | "appointment_cancellation"
  | "payment_received"
  | "service_completed"
  | "new_customer_registration";

export type AdminNotificationSettings = Record<AdminNotificationKey, boolean>;

export const ADMIN_NOTIFICATION_KEYS: AdminNotificationKey[] = [
  "new_booking_request",
  "quick_booking_lead",
  "customer_reschedule_request",
  "appointment_cancellation",
  "payment_received",
  "service_completed",
  "new_customer_registration"
];

export const getAdminNotificationSettings = cache(async (): Promise<AdminNotificationSettings> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("admin_notification_settings").select(ADMIN_NOTIFICATION_KEYS.join(", ")).eq("id", 1).single();

  const row = (data ?? {}) as Partial<AdminNotificationSettings>;
  return Object.fromEntries(ADMIN_NOTIFICATION_KEYS.map((key) => [key, row[key] !== false])) as AdminNotificationSettings;
});

export async function isAdminNotificationEnabled(key: AdminNotificationKey): Promise<boolean> {
  const settings = await getAdminNotificationSettings();
  return settings[key];
}

export type AppointmentSettings = {
  admin_approval_required: boolean;
};

export const getAppointmentSettings = cache(async (): Promise<AppointmentSettings> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("appointment_settings").select("admin_approval_required").eq("id", 1).single();
  return { admin_approval_required: data?.admin_approval_required !== false };
});
