"use server";

import { revalidatePath } from "next/cache";
import { verifySession, assertAccountActive } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import {
  countActiveAppointments,
  getAvailableSlots,
  getAllSlotDefsAdmin,
  getSlotLabel,
  isSlotWithinWorkingHours,
  type SlotAvailability
} from "@/lib/slots/dal";
import { SLOT_CAPACITY } from "@/lib/slots/constants";
import { getAppointmentSettings } from "@/lib/settings/dal";
import { todayInMelbourne } from "@/lib/datetime/melbourne";
import { notifyAllAdmins } from "@/lib/notifications/create";
import { sendEmail } from "@/lib/email/send";
import { bookingRequestReceivedEmail, appointmentConfirmedEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";

export type AppointmentFormState = { error?: string; success?: boolean } | undefined;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

export async function getSlotsForBooking(date: string): Promise<SlotAvailability> {
  await verifySession();
  return getAvailableSlots(date);
}

export async function createAppointment(_state: AppointmentFormState, formData: FormData): Promise<AppointmentFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const vehicleId = String(formData.get("vehicleId") ?? "");
  const serviceSlug = String(formData.get("serviceSlug") ?? "");
  const appointmentDate = String(formData.get("appointmentDate") ?? "");
  const slotKey = String(formData.get("slotKey") ?? "");
  const customerNotes = String(formData.get("customerNotes") ?? "").trim();

  if (!vehicleId) return { error: "Choose a vehicle." };
  if (!serviceSlug) return { error: "Choose a service." };
  if (!appointmentDate) return { error: "Choose a date." };
  if (!(await getAllSlotDefsAdmin()).some((s) => s.key === slotKey)) return { error: "Choose a time slot." };

  const today = todayInMelbourne();
  if (appointmentDate < today) return { error: "Choose a date from today onward." };

  const supabase = createServiceClient();

  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("id, customer_id")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!vehicle || vehicle.customer_id !== session.userId) return { error: "Vehicle not found." };

  const { data: service } = await supabase
    .from("services")
    .select("id, title")
    .eq("slug", serviceSlug)
    .eq("status", "Active")
    .is("deleted_at", null)
    .maybeSingle();
  if (!service) return { error: "Service not found." };

  if (!(await isSlotWithinWorkingHours(appointmentDate, slotKey)))
    return { error: "This slot is outside the workshop's working hours on the selected date." };

  const { data: blocked } = await supabase
    .from("slot_blocks")
    .select("id")
    .eq("slot_date", appointmentDate)
    .eq("slot_key", slotKey)
    .maybeSingle();
  if (blocked) return { error: "This slot is not available on the selected date." };

  if ((await countActiveAppointments(appointmentDate, slotKey)) >= SLOT_CAPACITY) {
    return { error: "This slot is fully booked. Please choose another." };
  }

  const { admin_approval_required } = await getAppointmentSettings();

  const { data: created, error } = await supabase
    .from("appointments")
    .insert({
      customer_id: session.userId,
      vehicle_id: vehicleId,
      service_id: service.id,
      appointment_date: appointmentDate,
      slot_key: slotKey,
      customer_notes: customerNotes || null,
      ...(admin_approval_required ? {} : { status: "CONFIRMED" })
    })
    .select("id")
    .single();

  if (error || !created) return { error: "Could not create your appointment. Please try again." };

  const { data: customer } = await supabase.from("users").select("name, email").eq("id", session.userId).maybeSingle();

  const timeLabel = await getSlotLabel(slotKey);

  if (customer) {
    const appUrl = await getAppUrl();
    if (admin_approval_required) {
      const bookingReceived = await bookingRequestReceivedEmail({
        name: customer.name,
        serviceTitle: service.title,
        dateLabel: formatDate(appointmentDate),
        timeLabel,
        appointmentsUrl: `${appUrl}/account/appointments`
      });
      await sendEmail({ to: customer.email, ...bookingReceived, notificationKey: "booking_request_received", userId: session.userId });
    } else {
      const confirmed = await appointmentConfirmedEmail({
        name: customer.name,
        serviceTitle: service.title,
        dateLabel: formatDate(appointmentDate),
        timeLabel,
        appointmentsUrl: `${appUrl}/account/appointments`
      });
      await sendEmail({ to: customer.email, ...confirmed, notificationKey: "appointment_confirmed", userId: session.userId });
    }
  }

  await notifyAllAdmins({
    category: "Appointments",
    title: admin_approval_required ? "New appointment request" : "New appointment confirmed",
    message: admin_approval_required
      ? `${customer?.name ?? "A customer"} requested ${service.title} on ${formatDate(appointmentDate)} (${timeLabel}).`
      : `${customer?.name ?? "A customer"} booked ${service.title} on ${formatDate(appointmentDate)} (${timeLabel}). Auto-confirmed.`,
    relatedAppointmentId: created.id,
    notificationKey: "new_booking_request",
    actionPath: "/admin/appointments",
    resource: "appointments"
  });

  revalidatePath("/account/appointments");
  revalidatePath("/account");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar");
  return { success: true };
}

export async function requestReschedule(_state: AppointmentFormState, formData: FormData): Promise<AppointmentFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const newDate = String(formData.get("newDate") ?? "");
  const newSlotKey = String(formData.get("newSlotKey") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!appointmentId) return { error: "Missing appointment." };
  if (!newDate) return { error: "Choose a date." };
  if (!(await getAllSlotDefsAdmin()).some((s) => s.key === newSlotKey)) return { error: "Choose a time slot." };

  const today = todayInMelbourne();
  if (newDate < today) return { error: "Choose a date from today onward." };

  const supabase = createServiceClient();

  const { data: appointment } = await supabase
    .from("appointments")
    .select("id, customer_id, status, appointment_date, slot_key")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!appointment || appointment.customer_id !== session.userId) return { error: "Appointment not found." };
  if (appointment.status !== "CONFIRMED") return { error: "Only confirmed appointments can be rescheduled." };

  const { data: blocked } = await supabase
    .from("slot_blocks")
    .select("id")
    .eq("slot_date", newDate)
    .eq("slot_key", newSlotKey)
    .maybeSingle();
  if (blocked) return { error: "This slot is not available on the selected date." };

  if ((await countActiveAppointments(newDate, newSlotKey, appointmentId)) >= SLOT_CAPACITY) {
    return { error: "This slot is fully booked. Please choose another." };
  }

  const { error } = await supabase
    .from("appointments")
    .update({
      status: "RESCHEDULE_REQUESTED",
      requested_date: newDate,
      requested_slot_key: newSlotKey,
      requested_reason: reason || null,
      updated_at: new Date().toISOString()
    })
    .eq("id", appointmentId);
  if (error) return { error: "Could not submit your reschedule request. Please try again." };

  const { data: customer } = await supabase.from("users").select("name").eq("id", session.userId).maybeSingle();
  const [previousLabel, newLabel] = await Promise.all([getSlotLabel(appointment.slot_key), getSlotLabel(newSlotKey)]);
  await notifyAllAdmins({
    category: "Appointments",
    title: "Reschedule request",
    message: `${customer?.name ?? "A customer"} requested to move their ${formatDate(appointment.appointment_date)} (${previousLabel}) appointment to ${formatDate(newDate)} (${newLabel}).${reason ? ` Reason: ${reason}` : ""}`,
    relatedAppointmentId: appointmentId,
    notificationKey: "customer_reschedule_request",
    actionPath: "/admin/appointments",
    resource: "appointments"
  });

  revalidatePath("/account/appointments");
  revalidatePath("/admin/appointments");
  return { success: true };
}
