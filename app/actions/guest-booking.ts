"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { sendAccountActivationLink } from "@/lib/activation/dal";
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
import { EMAIL_RE } from "@/lib/validation";
import { sendEmail } from "@/lib/email/send";
import { bookingRequestReceivedEmail, appointmentConfirmedEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";
import { normalizeRego } from "@/lib/vehicles/rego";

export type GuestBookingFormState =
  | { error: string; success?: undefined; activationUrl?: undefined }
  | { error?: undefined; success: true; activationUrl: string | null }
  | undefined;

export type QuickBookingFormState = { error?: string; success?: boolean } | undefined;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

export async function getPublicSlots(date: string): Promise<SlotAvailability> {
  return getAvailableSlots(date);
}

export async function submitGuestBooking(_state: GuestBookingFormState, formData: FormData): Promise<GuestBookingFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const make = String(formData.get("make") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const year = Number(formData.get("year"));
  const registrationNumber = normalizeRego(String(formData.get("registrationNumber") ?? ""));
  const fuelType = String(formData.get("fuelType") ?? "Petrol");
  const odometerReading = formData.get("odometerReading") ? Number(formData.get("odometerReading")) : null;
  const serviceSlug = String(formData.get("serviceSlug") ?? "");
  const appointmentDate = String(formData.get("appointmentDate") ?? "");
  const slotKey = String(formData.get("slotKey") ?? "");
  const customerNotes = String(formData.get("customerNotes") ?? "").trim();

  if (name.length < 2) return { error: "Enter your full name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (phone.length < 6) return { error: "Enter a valid phone number." };
  if (!make || !model) return { error: "Enter your vehicle's make and model." };
  if (!Number.isInteger(year) || year < 1990 || year > 2099) return { error: "Enter a valid vehicle year." };
  if (!registrationNumber) return { error: "Enter your vehicle's registration number." };
  if (!serviceSlug) return { error: "Choose a service." };
  if (!appointmentDate) return { error: "Choose a date." };
  if (!(await getAllSlotDefsAdmin()).some((s) => s.key === slotKey)) return { error: "Choose a time slot." };

  const today = todayInMelbourne();
  if (appointmentDate < today) return { error: "Choose a date from today onward." };

  const supabase = createServiceClient();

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

  const { data: existingUser } = await supabase
    .from("users")
    .select("id, password_hash, role, name, phone")
    .eq("email", email)
    .maybeSingle();
  if (existingUser && existingUser.role === "admin") return { error: "This email address cannot be used for a booking." };
  if (existingUser && existingUser.password_hash) {
    return { error: "An account already exists with this email. Please log in to book an appointment." };
  }

  // Resolve the vehicle and check its ownership BEFORE creating any account, so a rego
  // clash never leaves an orphan user row behind.
  const { data: existingVehicle } = await supabase
    .from("vehicles")
    .select("id, customer_id")
    .eq("registration_number", registrationNumber)
    .is("deleted_at", null)
    .maybeSingle();
  if (existingVehicle && existingVehicle.customer_id !== existingUser?.id) {
    return { error: "This registration number is already registered under another account. Please log in or contact us." };
  }

  let customerId: string;
  let isNewAccount: boolean;

  if (existingUser) {
    customerId = existingUser.id;
    isNewAccount = false;
    // Only fill in name/phone the account doesn't have yet -- a repeat guest booking under the
    // same (still unverified) email must not silently overwrite contact info from an earlier one.
    const updates: Record<string, string> = {};
    if (!existingUser.name) updates.name = name;
    if (!existingUser.phone) updates.phone = phone;
    if (Object.keys(updates).length > 0) await supabase.from("users").update(updates).eq("id", customerId);
  } else {
    const { data: created, error } = await supabase.from("users").insert({ name, email, phone, password_hash: null }).select("id").single();
    if (error || !created) return { error: "Could not create your account. Please try again." };
    customerId = created.id;
    isNewAccount = true;
  }

  let vehicleId: string;
  if (existingVehicle) {
    vehicleId = existingVehicle.id;
  } else {
    const { data: createdVehicle, error } = await supabase
      .from("vehicles")
      .insert({
        customer_id: customerId,
        make,
        model,
        year,
        registration_number: registrationNumber,
        fuel_type: fuelType,
        odometer_reading: odometerReading
      })
      .select("id")
      .single();
    if (error || !createdVehicle) return { error: "Could not save your vehicle details. Please try again." };
    vehicleId = createdVehicle.id;
  }

  const { admin_approval_required } = await getAppointmentSettings();

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .insert({
      customer_id: customerId,
      vehicle_id: vehicleId,
      service_id: service.id,
      appointment_date: appointmentDate,
      slot_key: slotKey,
      customer_notes: customerNotes || null,
      ...(admin_approval_required ? {} : { status: "CONFIRMED" })
    })
    .select("id")
    .single();
  if (appointmentError || !appointment) return { error: "Could not submit your booking. Please try again." };

  const appUrl = await getAppUrl();

  const activationUrl = isNewAccount ? (await sendAccountActivationLink(customerId, name, email)).activationPath : null;

  const timeLabel = await getSlotLabel(slotKey);

  if (admin_approval_required) {
    const bookingReceived = await bookingRequestReceivedEmail({
      name,
      serviceTitle: service.title,
      dateLabel: formatDate(appointmentDate),
      timeLabel,
      appointmentsUrl: `${appUrl}/account/appointments`
    });
    await sendEmail({ to: email, ...bookingReceived, notificationKey: "booking_request_received", userId: customerId });
  } else {
    const confirmed = await appointmentConfirmedEmail({
      name,
      serviceTitle: service.title,
      dateLabel: formatDate(appointmentDate),
      timeLabel,
      appointmentsUrl: `${appUrl}/account/appointments`
    });
    await sendEmail({ to: email, ...confirmed, notificationKey: "appointment_confirmed", userId: customerId });
  }

  await notifyAllAdmins({
    category: "Appointments",
    title: admin_approval_required ? "New appointment request" : "New appointment confirmed",
    message: admin_approval_required
      ? `${name} requested ${service.title} on ${formatDate(appointmentDate)} (${timeLabel}).`
      : `${name} booked ${service.title} on ${formatDate(appointmentDate)} (${timeLabel}). Auto-confirmed.`,
    relatedAppointmentId: appointment.id,
    notificationKey: "new_booking_request",
    actionPath: "/admin/appointments",
    resource: "appointments"
  });

  return { success: true, activationUrl };
}

export async function submitQuickBooking(_state: QuickBookingFormState, formData: FormData): Promise<QuickBookingFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const serviceHint = String(formData.get("serviceHint") ?? "").trim();
  const preferredDate = String(formData.get("preferredDate") ?? "").trim();

  if (name.length < 2) return { error: "Enter your name." };
  if (phone.length < 6) return { error: "Enter a valid phone number." };

  const supabase = createServiceClient();
  const { data: created, error } = await supabase
    .from("quick_bookings")
    .insert({
      name,
      phone,
      service_hint: serviceHint || null,
      preferred_date: preferredDate || null
    })
    .select("id")
    .single();
  if (error || !created) return { error: "Could not submit your request. Please try again." };

  await notifyAllAdmins({
    category: "Quick Booking",
    title: "New quick booking enquiry",
    message: `${name} (${phone}) asked to be contacted about ${serviceHint || "a service"}${preferredDate ? ` around ${formatDate(preferredDate)}` : ""}.`,
    notificationKey: "quick_booking_lead",
    actionPath: "/admin/quick-bookings",
    resource: "quick-bookings"
  });

  return { success: true };
}
