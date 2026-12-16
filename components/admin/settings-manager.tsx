"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Building2, Clock, CalendarDays, Bell, ChevronRight, Landmark } from "lucide-react";
import { AdminCard } from "@/components/admin/admin-shell";
import { SectionTitle } from "@/components/admin/admin-pages";
import { Drawer } from "@/components/ui/drawer";
import {
  updateWorkshopProfile,
  updateBankDetails,
  updateWorkingHours,
  updateNotificationSettings,
  updateAdminNotificationSettings,
  updateAppointmentSettings,
  type SettingsFormState
} from "@/app/actions/settings-admin";
import { addSlotDef, updateSlotDef, toggleSlotDefActive, type SlotFormState } from "@/app/actions/slots";
import { compressImage } from "@/lib/vehicles/compress-image";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type {
  WorkshopProfile,
  WorkingHoursRow,
  NotificationSettings,
  AdminNotificationSettings,
  AppointmentSettings
} from "@/lib/settings/dal";
import type { SlotDef } from "@/lib/slots/dal";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]";

function SuccessOrError({ state }: { state: SettingsFormState }) {
  if (state?.success)
    return <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">Saved.</p>;
  if (state?.error)
    return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>;
  return null;
}

function SaveButton({ pending, label }: { pending: boolean; label: string }) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "settings", "update");
  if (!canUpdate) return <p className="text-xs font-semibold text-[#89968e]">You don&apos;t have permission to save changes here.</p>;
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-[#ff7000] px-5 py-3 text-sm font-black text-[#17342b] disabled:opacity-60"
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

const LOGO_ACCEPT_TYPES = ["image/png", "image/jpeg"];

function WorkshopProfilePanel({ profile }: { profile: WorkshopProfile }) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateWorkshopProfile, undefined);
  const [logoPreview, setLogoPreview] = useState<string | null>(profile.logoUrl);
  const [compressing, setCompressing] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const compressedFileRef = useRef<File | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!LOGO_ACCEPT_TYPES.includes(file.type)) {
      setLogoError("Only PNG or JPG images are accepted.");
      event.target.value = "";
      return;
    }
    setLogoError(null);

    setCompressing(true);
    try {
      const compressed = await compressImage(file);
      compressedFileRef.current = compressed;
      setLogoPreview(URL.createObjectURL(compressed));
    } catch {
      compressedFileRef.current = file;
      setLogoPreview(URL.createObjectURL(file));
    } finally {
      setCompressing(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (compressedFileRef.current) formData.set("logo", compressedFileRef.current);
    startTransition(() => formAction(formData));
  }

  return (
    <>
      <p className="text-sm leading-6 text-[#65776c]">Basic business details, used across the site and future customer communications.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <SuccessOrError state={state} />

        <div className="flex items-center gap-4">
          {logoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element -- transient blob: preview, not eligible for next/image optimization
            <img src={logoPreview} alt="Workshop logo" className="h-16 w-16 rounded-xl border border-[#d8e3d9] object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-[#d8e3d9] text-xs text-[#89968e]">
              Logo
            </div>
          )}
          <label className="block flex-1 text-sm font-bold">
            Logo
            <input
              type="file"
              accept="image/png,image/jpeg"
              required={!profile.logoUrl}
              onChange={handleFileChange}
              className={inputClass}
            />
            <span className="mt-1 block text-xs font-normal text-[#89968e]">PNG or JPG only.</span>
            {logoError ? <span className="mt-1 block text-xs font-semibold text-red-600">{logoError}</span> : null}
          </label>
        </div>

        <label className="block text-sm font-bold">
          Business / workshop name
          <input name="name" required defaultValue={profile.name} className={inputClass} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            Phone number
            <input name="phone" required defaultValue={profile.phone ?? ""} className={inputClass} />
          </label>
          <label className="text-sm font-bold">
            Landline <span className="font-normal text-[#89968e]">(optional)</span>
            <input
              name="landline"
              type="tel"
              inputMode="tel"
              defaultValue={profile.landline ?? ""}
              onChange={(e) => {
                e.target.value = e.target.value.replace(/[^\d+\-() ]/g, "");
              }}
              className={inputClass}
            />
          </label>
        </div>

        <label className="block text-sm font-bold">
          Email
          <input name="email" type="email" required defaultValue={profile.email ?? ""} className={inputClass} />
        </label>

        <label className="block text-sm font-bold">
          Address
          <input name="address" required defaultValue={profile.address ?? ""} className={inputClass} />
        </label>
        <label className="block text-sm font-bold">
          Website
          <input name="website" required defaultValue={profile.website ?? ""} placeholder="https://" className={inputClass} />
        </label>

        <label className="block text-sm font-bold">
          Business description
          <textarea name="description" required rows={3} defaultValue={profile.description ?? ""} className={inputClass} />
        </label>

        <SaveButton pending={pending || compressing} label="Save changes" />
      </form>
    </>
  );
}

function BankDetailsPanel({ profile }: { profile: WorkshopProfile }) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateBankDetails, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  return (
    <>
      <p className="text-sm leading-6 text-[#65776c]">Shown on customer invoices so they know where to send a bank transfer.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <SuccessOrError state={state} />

        <label className="block text-sm font-bold">
          Account name
          <input name="bank_account_name" defaultValue={profile.bank_account_name ?? ""} className={inputClass} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            BSB
            <input name="bank_bsb" defaultValue={profile.bank_bsb ?? ""} className={inputClass} />
          </label>
          <label className="text-sm font-bold">
            Account number
            <input name="bank_account_number" defaultValue={profile.bank_account_number ?? ""} className={inputClass} />
          </label>
        </div>

        <SaveButton pending={pending} label="Save bank details" />
      </form>
    </>
  );
}

const DAY_LABELS: { day: number; label: string }[] = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 0, label: "Sunday" }
];

function WorkingHoursPanel({ hours }: { hours: WorkingHoursRow[] }) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateWorkingHours, undefined);
  const byDay = new Map(hours.map((h) => [h.day_of_week, h]));
  const [openDays, setOpenDays] = useState<Record<number, boolean>>(
    Object.fromEntries(DAY_LABELS.map(({ day }) => [day, byDay.get(day)?.is_open ?? true]))
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  return (
    <>
      <p className="text-sm leading-6 text-[#65776c]">
        Booking availability is calculated from these hours — closed days show no bookable slots.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <SuccessOrError state={state} />

        {DAY_LABELS.map(({ day, label }) => {
          const row = byDay.get(day);
          const isOpen = openDays[day];
          return (
            <div key={day} className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  name={`day_${day}_open`}
                  defaultChecked={row?.is_open ?? true}
                  onChange={(e) => setOpenDays((prev) => ({ ...prev, [day]: e.target.checked }))}
                  className="h-4 w-4"
                />
                {label}
              </label>
              {isOpen ? (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="time"
                    name={`day_${day}_start`}
                    defaultValue={row?.open_time?.slice(0, 5) ?? "08:30"}
                    className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2"
                  />
                  <span className="text-[#89968e]">to</span>
                  <input
                    type="time"
                    name={`day_${day}_end`}
                    defaultValue={row?.close_time?.slice(0, 5) ?? "17:30"}
                    className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2"
                  />
                </div>
              ) : (
                <span className="mt-2 block text-sm font-semibold text-[#89968e]">Closed</span>
              )}
            </div>
          );
        })}

        <SaveButton pending={pending} label="Save working hours" />
      </form>
    </>
  );
}

const CUSTOMER_NOTIFICATION_ROWS: { key: keyof NotificationSettings; label: string }[] = [
  { key: "booking_request_received", label: "Booking Received" },
  { key: "appointment_confirmed", label: "Appointment Approved" },
  { key: "appointment_rejected", label: "Appointment Rejected" },
  { key: "appointment_rescheduled", label: "Appointment Rescheduled" },
  { key: "appointment_cancelled", label: "Appointment Cancelled" },
  { key: "service_completed", label: "Service Completed" },
  { key: "invoice_generated", label: "Invoice Generated" },
  { key: "quotation_generated", label: "Quotation Generated" },
  { key: "payment_receipt", label: "Payment Received" },
  { key: "account_activation", label: "Account Created" },
  { key: "invoice_overdue_reminder", label: "Invoice Overdue Reminder (15 days)" }
];

const ADMIN_NOTIFICATION_ROWS: { key: keyof AdminNotificationSettings; label: string }[] = [
  { key: "new_booking_request", label: "New Booking Request" },
  { key: "quick_booking_lead", label: "Quick Booking Lead" },
  { key: "customer_reschedule_request", label: "Customer Reschedule Request" },
  { key: "appointment_cancellation", label: "Appointment Cancellation" },
  { key: "payment_received", label: "Payment Received" },
  { key: "service_completed", label: "Service Completed" },
  { key: "new_customer_registration", label: "New Customer Registration" }
];

function NotificationTableHead({ columns }: { columns: [string, string] }) {
  return (
    <div className="grid grid-cols-[1fr_64px_64px] items-center gap-2 bg-[#f5f8f3] px-4 py-3 text-[10px] font-black tracking-[0.1em] text-[#718177] uppercase">
      <span>Notification</span>
      <span className="text-center">{columns[0]}</span>
      <span className="text-center">{columns[1]}</span>
    </div>
  );
}

function CustomerNotificationsPanel({ settings, inAppSettings }: { settings: NotificationSettings; inAppSettings: NotificationSettings }) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateNotificationSettings, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm leading-6 text-[#65776c]">
        Choose which customer notifications are sent. Email goes out via Resend; In-App shows up in the customer&apos;s portal Notifications
        section. Password reset emails always send.
      </p>

      <SuccessOrError state={state} />

      <div className="overflow-hidden rounded-xl border border-[#e0e9e0]">
        <NotificationTableHead columns={["Email", "In-App"]} />
        <div className="divide-y divide-[#e5ece5]">
          {CUSTOMER_NOTIFICATION_ROWS.map(({ key, label }) => (
            <div key={key} className="grid grid-cols-[1fr_64px_64px] items-center gap-2 px-4 py-3 text-sm">
              <span>{label}</span>
              <span className="flex justify-center">
                <input type="checkbox" name={`${key}_email`} defaultChecked={settings[key]} className="h-4 w-4" />
              </span>
              <span className="flex justify-center">
                <input type="checkbox" name={`${key}_inapp`} defaultChecked={inAppSettings[key]} className="h-4 w-4" />
              </span>
            </div>
          ))}
        </div>
      </div>

      <SaveButton pending={pending} label="Save customer notifications" />
    </form>
  );
}

function AdminNotificationsPanel({ settings }: { settings: AdminNotificationSettings }) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateAdminNotificationSettings, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm leading-6 text-[#65776c]">
        Admin gets notified in-app for every event below — that stays on, since the dashboard bell relies on it. Choose which ones also go
        out by email to every admin account.
      </p>

      <SuccessOrError state={state} />

      <div className="overflow-hidden rounded-xl border border-[#e0e9e0]">
        <NotificationTableHead columns={["In-App", "Email"]} />
        <div className="divide-y divide-[#e5ece5]">
          {ADMIN_NOTIFICATION_ROWS.map(({ key, label }) => (
            <div key={key} className="grid grid-cols-[1fr_64px_64px] items-center gap-2 px-4 py-3 text-sm">
              <span>{label}</span>
              <span className="flex justify-center">
                <input type="checkbox" checked disabled className="h-4 w-4 accent-[#a3b0a8] opacity-70" />
              </span>
              <span className="flex justify-center">
                <input type="checkbox" name={key} defaultChecked={settings[key]} className="h-4 w-4" />
              </span>
            </div>
          ))}
        </div>
      </div>

      <SaveButton pending={pending} label="Save admin notifications" />
    </form>
  );
}

function NotificationSettingsPanel({
  settings,
  inAppSettings,
  adminSettings
}: {
  settings: NotificationSettings;
  inAppSettings: NotificationSettings;
  adminSettings: AdminNotificationSettings;
}) {
  const [tab, setTab] = useState<"customer" | "admin">("customer");
  const tabClass = (t: "customer" | "admin") =>
    tab === t
      ? "rounded-lg bg-[#193b2e] px-3 py-2 text-xs font-bold text-[var(--gold)]"
      : "rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold text-[#17342b] hover:bg-[#f5f8f3]";

  return (
    <>
      <div className="mb-5 flex gap-2">
        <button type="button" onClick={() => setTab("customer")} className={tabClass("customer")}>
          Customer Notifications
        </button>
        <button type="button" onClick={() => setTab("admin")} className={tabClass("admin")}>
          Admin Notifications
        </button>
      </div>
      {tab === "customer" ? (
        <CustomerNotificationsPanel settings={settings} inAppSettings={inAppSettings} />
      ) : (
        <AdminNotificationsPanel settings={adminSettings} />
      )}
    </>
  );
}

function SlotEditForm({ slot, onDone }: { slot: SlotDef; onDone: () => void }) {
  const [state, formAction, pending] = useActionState<SlotFormState, FormData>(updateSlotDef, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("key", slot.key);
    startTransition(() => formAction(formData));
  }

  useEffect(() => {
    if (state?.success) onDone();
  }, [state, onDone]);

  if (state?.success) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-[#ff7000]/40 bg-[#fffdf7] px-4 py-3 text-sm">
      {state?.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{state.error}</p>
      ) : null}
      <input
        name="label"
        required
        defaultValue={slot.label}
        placeholder="Slot name"
        className="w-full rounded-lg border border-[#d8e3d9] bg-white px-3 py-2 text-sm"
      />
      <div className="flex items-center gap-2">
        <input
          type="time"
          name="start_time"
          required
          defaultValue={slot.start_time.slice(0, 5)}
          className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2"
        />
        <span className="text-[#89968e]">to</span>
        <input
          type="time"
          name="end_time"
          required
          defaultValue={slot.end_time.slice(0, 5)}
          className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#ff7000] px-3 py-2 text-xs font-black text-[#17342b] disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onDone} className="rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold text-[#65776c]">
          Cancel
        </button>
      </div>
    </form>
  );
}

function SlotToggleButton({ slot }: { slot: SlotDef }) {
  const [state, formAction, pending] = useActionState<SlotFormState, FormData>(toggleSlotDefActive, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("key", slot.key);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="text-right">
      <button type="submit" disabled={pending} className="text-xs font-bold text-[#718177] disabled:opacity-40">
        {pending ? "..." : slot.is_active ? "Disable" : "Enable"}
      </button>
      {state?.error ? <p className="mt-1 max-w-[160px] text-[11px] font-semibold text-red-600">{state.error}</p> : null}
    </form>
  );
}

function SlotRow({ slot }: { slot: SlotDef }) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "settings", "update");
  const [editing, setEditing] = useState(false);
  if (editing) return <SlotEditForm slot={slot} onDone={() => setEditing(false)} />;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm">
      <div>
        <p className={`font-bold ${slot.is_active ? "" : "text-[#a3b0a8]"}`}>
          {slot.label}
          {!slot.is_active ? " (disabled)" : ""}
        </p>
        <p className="mt-1 text-xs text-[#7a8a80]">
          {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
        </p>
      </div>
      {canUpdate && (
        <div className="flex shrink-0 items-center gap-4">
          <button type="button" onClick={() => setEditing(true)} className="text-xs font-bold text-[#ff7000]">
            Edit
          </button>
          <SlotToggleButton slot={slot} />
        </div>
      )}
    </div>
  );
}

function AddSlotForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<SlotFormState, FormData>(addSlotDef, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  useEffect(() => {
    if (state?.success) onDone();
  }, [state, onDone]);

  if (state?.success) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-[#ff7000]/40 bg-[#fffdf7] px-4 py-3 text-sm">
      {state?.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{state.error}</p>
      ) : null}
      <input
        name="label"
        required
        placeholder="Slot name, e.g. Evening"
        className="w-full rounded-lg border border-[#d8e3d9] bg-white px-3 py-2 text-sm"
      />
      <div className="flex items-center gap-2">
        <input type="time" name="start_time" required className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2" />
        <span className="text-[#89968e]">to</span>
        <input type="time" name="end_time" required className="rounded-lg border border-[#d8e3d9] bg-white px-3 py-2" />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#ff7000] px-3 py-2 text-xs font-black text-[#17342b] disabled:opacity-60"
        >
          {pending ? "Adding..." : "Add slot"}
        </button>
        <button type="button" onClick={onDone} className="rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold text-[#65776c]">
          Cancel
        </button>
      </div>
    </form>
  );
}

function AppointmentSettingsPanel({ settings, slotDefs }: { settings: AppointmentSettings; slotDefs: SlotDef[] }) {
  const currentUser = useCurrentUser();
  const canCreateSlot = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "settings", "create");

  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(updateAppointmentSettings, undefined);
  const [addingSlot, setAddingSlot] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  return (
    <>
      <p className="text-sm leading-6 text-[#65776c]">Control how new bookings are approved and which time slots are offered.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <SuccessOrError state={state} />

        <div className="flex items-center justify-between rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm">
          <div>
            <p className="font-bold">Admin approval</p>
            <p className="mt-1 text-xs text-[#7a8a80]">On: new bookings wait for admin approval. Off: bookings are auto-confirmed.</p>
          </div>
          <input type="checkbox" name="admin_approval_required" defaultChecked={settings.admin_approval_required} className="h-4 w-4" />
        </div>

        <SaveButton pending={pending} label="Save appointment settings" />
      </form>

      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Appointment slots</p>
          {!addingSlot && canCreateSlot && (
            <button type="button" onClick={() => setAddingSlot(true)} className="text-xs font-bold text-[#ff7000]">
              Add slot
            </button>
          )}
        </div>
        {slotDefs.map((slot) => (
          <SlotRow key={slot.key} slot={slot} />
        ))}
        {addingSlot && <AddSlotForm onDone={() => setAddingSlot(false)} />}
      </div>

      <div className="mt-6 rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm">
        <p className="font-bold">Reschedule flow</p>
        <p className="mt-1 text-xs text-[#7a8a80]">
          Already active: when you reschedule an appointment it&apos;s auto-confirmed. When a customer requests a reschedule, it stays
          pending until you approve or reject it.
        </p>
      </div>
    </>
  );
}

type SectionKey = "profile" | "bank" | "hours" | "appointments" | "notifications";

const SECTIONS: { key: SectionKey; label: string; description: string; icon: typeof Building2 }[] = [
  { key: "profile", label: "Workshop Profile", description: "Business name, logo, and contact details", icon: Building2 },
  { key: "bank", label: "Bank Details", description: "Bank account shown on customer invoices", icon: Landmark },
  { key: "hours", label: "Working Hours", description: "Controls which days and times are bookable", icon: Clock },
  { key: "appointments", label: "Appointment Settings", description: "Admin approval, time slots, reschedule flow", icon: CalendarDays },
  { key: "notifications", label: "Notifications", description: "Customer and admin email + in-app alerts", icon: Bell }
];

function SettingsListItem({
  icon: Icon,
  label,
  description,
  badge,
  onClick
}: {
  icon: typeof Building2;
  label: string;
  description: string;
  badge?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-[#f5f8f3]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(255,112,0,0.1)] text-[#ff7000]">
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-[#17342b]">{label}</p>
        <p className="mt-1 truncate text-sm text-[#65776c]">{description}</p>
      </div>
      {badge}
      <ChevronRight size={18} className="shrink-0 text-[#a3b0a8]" />
    </button>
  );
}

export function SettingsManager({
  title,
  description,
  navTitle,
  workshopProfile,
  workingHours,
  notificationSettings,
  notificationInAppSettings,
  adminNotificationSettings,
  appointmentSettings,
  slotDefs
}: {
  title: string;
  description: string;
  navTitle: string;
  workshopProfile: WorkshopProfile;
  workingHours: WorkingHoursRow[];
  notificationSettings: NotificationSettings;
  notificationInAppSettings: NotificationSettings;
  adminNotificationSettings: AdminNotificationSettings;
  appointmentSettings: AppointmentSettings;
  slotDefs: SlotDef[];
}) {
  const [activeKey, setActiveKey] = useState<SectionKey | null>(null);
  const activeSection = SECTIONS.find((s) => s.key === activeKey);

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <AdminCard className="divide-y divide-[#e5ece5] overflow-hidden">
        {SECTIONS.map((s) => (
          <SettingsListItem key={s.key} icon={s.icon} label={s.label} description={s.description} onClick={() => setActiveKey(s.key)} />
        ))}
      </AdminCard>

      <Drawer open={activeKey !== null} onClose={() => setActiveKey(null)} title={activeSection?.label ?? ""}>
        {activeKey === "profile" && <WorkshopProfilePanel profile={workshopProfile} />}
        {activeKey === "bank" && <BankDetailsPanel profile={workshopProfile} />}
        {activeKey === "hours" && <WorkingHoursPanel hours={workingHours} />}
        {activeKey === "appointments" && <AppointmentSettingsPanel settings={appointmentSettings} slotDefs={slotDefs} />}
        {activeKey === "notifications" && (
          <NotificationSettingsPanel
            settings={notificationSettings}
            inAppSettings={notificationInAppSettings}
            adminSettings={adminNotificationSettings}
          />
        )}
      </Drawer>
    </>
  );
}
