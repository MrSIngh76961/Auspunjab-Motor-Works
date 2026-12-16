"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminSection, verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { createNotification, notifyAllAdmins } from "@/lib/notifications/create";
import { getRescheduleHistory, type RescheduleHistoryRecord } from "@/lib/appointments/dal";
import { SLOT_CAPACITY } from "@/lib/slots/constants";
import { countActiveAppointments, getAllSlotDefsAdmin, getSlotLabel, isSlotWithinWorkingHours } from "@/lib/slots/dal";
import { sendEmail } from "@/lib/email/send";
import {
  appointmentCancelledEmail,
  appointmentConfirmedEmail,
  appointmentRejectedEmail,
  appointmentRescheduledEmail,
  invoiceCreatedEmail,
  rescheduleDeclinedEmail,
  serviceCompletedEmail,
  serviceCompletedWithInvoiceEmail
} from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";
import { getWorkshopProfile, getNotificationSettings, isInAppNotificationEnabled, type NotificationKey } from "@/lib/settings/dal";

export type AppointmentActionState = { error?: string; success?: boolean } | undefined;

export async function getAppointmentHistory(appointmentId: string): Promise<RescheduleHistoryRecord[]> {
  await verifyAdminSection("appointments");
  return getRescheduleHistory(appointmentId);
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

type AppointmentRow = {
  id: string;
  customer_id: string;
  appointment_date: string;
  slot_key: string;
  status: string;
  requested_date: string | null;
  requested_slot_key: string | null;
  requested_reason: string | null;
  customer: { name: string; email: string } | null;
  service: { title: string } | null;
};

async function loadAppointment(supabase: ReturnType<typeof createServiceClient>, id: string): Promise<AppointmentRow | null> {
  const { data } = await supabase
    .from("appointments")
    .select(
      "id, customer_id, appointment_date, slot_key, status, requested_date, requested_slot_key, requested_reason, users(name, email), services(title)"
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as Omit<AppointmentRow, "customer" | "service"> & {
    users: AppointmentRow["customer"];
    services: AppointmentRow["service"];
  };
  return { ...row, customer: row.users, service: row.services };
}

function revalidateAppointmentPaths() {
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar");
  revalidatePath("/account/appointments");
  revalidatePath("/account");
}

const SIMPLE_TRANSITIONS: Record<
  string,
  {
    from: string[];
    to: string;
    notify: (
      a: AppointmentRow,
      reason: string,
      timeLabel: string,
      workshopName: string
    ) => { category: string; title: string; message: string } | null;
    email: (a: AppointmentRow, reason: string, appUrl: string, timeLabel: string) => Promise<{ subject: string; html: string } | null>;
    notificationKey: NotificationKey | null;
  }
> = {
  approve: {
    from: ["PENDING_APPROVAL"],
    to: "CONFIRMED",
    notificationKey: "appointment_confirmed",
    notify: (a, _reason, timeLabel) => ({
      category: "Appointments",
      title: "Your appointment is confirmed",
      message: `Your appointment on ${formatDate(a.appointment_date)} (${timeLabel}) has been confirmed.`
    }),
    email: async (a, _reason, appUrl, timeLabel) =>
      appointmentConfirmedEmail({
        name: a.customer?.name ?? "there",
        serviceTitle: a.service?.title ?? "your service",
        dateLabel: formatDate(a.appointment_date),
        timeLabel,
        appointmentsUrl: `${appUrl}/account/appointments`
      })
  },
  reject: {
    from: ["PENDING_APPROVAL"],
    to: "REJECTED",
    notificationKey: "appointment_rejected",
    notify: (a, reason, timeLabel) => ({
      category: "Appointments",
      title: "Your appointment request was declined",
      message: `We could not confirm your appointment request for ${formatDate(a.appointment_date)} (${timeLabel}).${reason ? ` Reason: ${reason}` : ""}`
    }),
    email: async (a, reason, appUrl, timeLabel) =>
      appointmentRejectedEmail({
        name: a.customer?.name ?? "there",
        serviceTitle: a.service?.title ?? "your service",
        dateLabel: formatDate(a.appointment_date),
        timeLabel,
        reason: reason || undefined,
        bookUrl: `${appUrl}/book`
      })
  },
  start: {
    from: ["CONFIRMED"],
    to: "IN_PROGRESS",
    notificationKey: null,
    notify: (_a, _reason, _timeLabel, workshopName) => ({
      category: "Service Updates",
      title: "Your service has started",
      message: `Work on your vehicle has started at ${workshopName}.`
    }),
    email: async () => null
  },
  cancel: {
    from: ["PENDING_APPROVAL", "CONFIRMED", "IN_PROGRESS"],
    to: "CANCELLED",
    notificationKey: "appointment_cancelled",
    notify: (a, reason, timeLabel) => ({
      category: "Appointments",
      title: "Your appointment was cancelled",
      message: `Your appointment on ${formatDate(a.appointment_date)} (${timeLabel}) has been cancelled.${reason ? ` Reason: ${reason}` : ""}`
    }),
    email: async (a, reason, appUrl, timeLabel) =>
      appointmentCancelledEmail({
        name: a.customer?.name ?? "there",
        serviceTitle: a.service?.title ?? "your service",
        dateLabel: formatDate(a.appointment_date),
        timeLabel,
        reason: reason || undefined,
        bookUrl: `${appUrl}/book`
      })
  },
  noShow: {
    from: ["CONFIRMED"],
    to: "NO_SHOW",
    notificationKey: null,
    notify: () => null,
    email: async () => null
  }
};

export async function updateAppointmentStatus(_state: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  await verifyAdminAction("appointments", "update");

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const action = String(formData.get("action") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  const transition = SIMPLE_TRANSITIONS[action];
  if (!appointmentId || !transition) return { error: "Invalid action." };

  const supabase = createServiceClient();
  const appointment = await loadAppointment(supabase, appointmentId);
  if (!appointment) return { error: "Appointment not found." };
  if (!transition.from.includes(appointment.status)) return { error: `Cannot ${action} an appointment that is ${appointment.status}.` };

  const { error } = await supabase
    .from("appointments")
    .update({ status: transition.to, admin_notes: reason || null, updated_at: new Date().toISOString() })
    .eq("id", appointmentId);
  if (error) return { error: "Could not update the appointment. Please try again." };

  const timeLabel = await getSlotLabel(appointment.slot_key);
  const workshopName = (await getWorkshopProfile()).name;

  const notification = transition.notify(appointment, reason, timeLabel, workshopName);
  if (notification && (!transition.notificationKey || (await isInAppNotificationEnabled(transition.notificationKey)))) {
    await createNotification({ userId: appointment.customer_id, relatedAppointmentId: appointmentId, ...notification });
  }

  if (appointment.customer) {
    const email = await transition.email(appointment, reason, await getAppUrl(), timeLabel);
    if (email && transition.notificationKey)
      await sendEmail({
        to: appointment.customer.email,
        ...email,
        notificationKey: transition.notificationKey,
        userId: appointment.customer_id
      });
  }

  revalidateAppointmentPaths();
  return { success: true };
}

export async function completeAppointmentWithInvoice(_state: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  await verifyAdminAction("appointments", "update");
  await verifyAdminAction("invoices", "create");

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const amount = Number(formData.get("amount"));

  if (!appointmentId) return { error: "Missing appointment." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount." };

  const supabase = createServiceClient();
  const appointment = await loadAppointment(supabase, appointmentId);
  if (!appointment) return { error: "Appointment not found." };
  if (appointment.status !== "IN_PROGRESS") return { error: `Cannot complete an appointment that is ${appointment.status}.` };

  const { error: appointmentError } = await supabase
    .from("appointments")
    .update({ status: "COMPLETED", updated_at: new Date().toISOString() })
    .eq("id", appointmentId);
  if (appointmentError) return { error: "Could not update the appointment. Please try again." };

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({ appointment_id: appointmentId, customer_id: appointment.customer_id, amount })
    .select("id, invoice_no")
    .single();
  if (invoiceError || !invoice) return { error: "Appointment completed, but the invoice could not be created. Please add it manually." };

  if (await isInAppNotificationEnabled("service_completed")) {
    await createNotification({
      userId: appointment.customer_id,
      relatedAppointmentId: appointmentId,
      category: "Service Updates",
      title: "Your service is complete",
      message: `Your service has been completed. An invoice of $${amount.toFixed(2)} is now outstanding. Thank you for choosing ${(await getWorkshopProfile()).name}.`
    });
  }

  if (appointment.customer) {
    const [notificationSettings, appUrl] = await Promise.all([getNotificationSettings(), getAppUrl()]);
    const serviceTitle = appointment.service?.title ?? "your service";
    const invoiceNumber = `INV-${invoice.invoice_no}`;
    const amountLabel = `$${amount.toFixed(2)}`;

    if (notificationSettings.service_completed && notificationSettings.invoice_generated) {
      // Both toggles on: one combined email instead of two separate ones.
      const combined = await serviceCompletedWithInvoiceEmail({
        name: appointment.customer.name,
        serviceTitle,
        invoiceNumber,
        amountLabel,
        invoicesUrl: `${appUrl}/account/invoices?focus=${invoice.id}`
      });
      await sendEmail({ to: appointment.customer.email, ...combined, userId: appointment.customer_id });
    } else if (notificationSettings.service_completed) {
      const completed = await serviceCompletedEmail({
        name: appointment.customer.name,
        serviceTitle,
        appointmentsUrl: `${appUrl}/account/appointments`
      });
      await sendEmail({ to: appointment.customer.email, ...completed, userId: appointment.customer_id });
    } else if (notificationSettings.invoice_generated) {
      const invoiceEmail = await invoiceCreatedEmail({
        name: appointment.customer.name,
        invoiceNumber,
        amountLabel,
        serviceTitle,
        invoicesUrl: `${appUrl}/account/invoices?focus=${invoice.id}`
      });
      await sendEmail({ to: appointment.customer.email, ...invoiceEmail, userId: appointment.customer_id });
    }
  }

  await notifyAllAdmins({
    category: "Service Updates",
    title: "Service completed",
    message: `${appointment.customer?.name ?? "A customer"}'s ${appointment.service?.title ?? "service"} has been marked complete. Invoice ${invoice.invoice_no} for $${amount.toFixed(2)} was created.`,
    relatedAppointmentId: appointmentId,
    notificationKey: "service_completed",
    actionPath: "/admin/appointments",
    resource: "appointments"
  });

  revalidateAppointmentPaths();
  revalidatePath("/admin/invoices");
  return { success: true };
}

export async function adminRescheduleAppointment(_state: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  await verifyAdminAction("appointments", "update");

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const newDate = String(formData.get("newDate") ?? "");
  const newSlotKey = String(formData.get("newSlotKey") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!appointmentId) return { error: "Missing appointment." };
  if (!newDate) return { error: "Choose a date." };
  if (!(await getAllSlotDefsAdmin()).some((s) => s.key === newSlotKey)) return { error: "Choose a time slot." };

  const supabase = createServiceClient();
  const appointment = await loadAppointment(supabase, appointmentId);
  if (!appointment) return { error: "Appointment not found." };
  if (!["PENDING_APPROVAL", "CONFIRMED"].includes(appointment.status)) {
    return { error: `Cannot reschedule an appointment that is ${appointment.status}.` };
  }

  const sameSlot = newDate === appointment.appointment_date && newSlotKey === appointment.slot_key;
  if (!sameSlot) {
    if (!(await isSlotWithinWorkingHours(newDate, newSlotKey)))
      return { error: "That slot is outside the workshop's working hours on the selected date." };

    const { data: blocked } = await supabase
      .from("slot_blocks")
      .select("id")
      .eq("slot_date", newDate)
      .eq("slot_key", newSlotKey)
      .maybeSingle();
    if (blocked) return { error: "That slot is blocked on the selected date." };

    if ((await countActiveAppointments(newDate, newSlotKey, appointmentId)) >= SLOT_CAPACITY) {
      return { error: "That slot is fully booked. Please choose another." };
    }
  }

  const { error } = await supabase
    .from("appointments")
    .update({ appointment_date: newDate, slot_key: newSlotKey, status: "CONFIRMED", updated_at: new Date().toISOString() })
    .eq("id", appointmentId);
  if (error) return { error: "Could not reschedule the appointment. Please try again." };

  await supabase.from("appointment_reschedule_history").insert({
    appointment_id: appointmentId,
    previous_date: appointment.appointment_date,
    previous_slot_key: appointment.slot_key,
    new_date: newDate,
    new_slot_key: newSlotKey,
    changed_by_role: "admin",
    reason: reason || null
  });

  const newTimeLabel = await getSlotLabel(newSlotKey);

  if (await isInAppNotificationEnabled("appointment_rescheduled")) {
    await createNotification({
      userId: appointment.customer_id,
      category: "Appointments",
      title: "Your appointment has been rescheduled",
      message: `Your appointment has been rescheduled by ${(await getWorkshopProfile()).name}. Your new appointment time is ${formatDate(newDate)} (${newTimeLabel}).`,
      relatedAppointmentId: appointmentId
    });
  }

  if (appointment.customer) {
    const rescheduledEmail = await appointmentRescheduledEmail({
      name: appointment.customer.name,
      serviceTitle: appointment.service?.title ?? "your service",
      dateLabel: formatDate(newDate),
      timeLabel: newTimeLabel,
      appointmentsUrl: `${await getAppUrl()}/account/appointments`
    });
    await sendEmail({
      to: appointment.customer.email,
      ...rescheduledEmail,
      notificationKey: "appointment_rescheduled",
      userId: appointment.customer_id
    });
  }

  revalidateAppointmentPaths();
  return { success: true };
}

export async function respondToRescheduleRequest(_state: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  await verifyAdminAction("appointments", "update");

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!appointmentId) return { error: "Missing appointment." };
  if (decision !== "approve" && decision !== "reject") return { error: "Invalid decision." };

  const supabase = createServiceClient();
  const appointment = await loadAppointment(supabase, appointmentId);
  if (!appointment) return { error: "Appointment not found." };
  if (appointment.status !== "RESCHEDULE_REQUESTED") return { error: "This appointment has no pending reschedule request." };
  if (!appointment.requested_date || !appointment.requested_slot_key) return { error: "No requested date/slot found." };

  if (decision === "reject") {
    const { error } = await supabase
      .from("appointments")
      .update({
        status: "CONFIRMED",
        requested_date: null,
        requested_slot_key: null,
        requested_reason: null,
        updated_at: new Date().toISOString()
      })
      .eq("id", appointmentId);
    if (error) return { error: "Could not update the appointment. Please try again." };

    const currentTimeLabel = await getSlotLabel(appointment.slot_key);

    if (await isInAppNotificationEnabled("appointment_rescheduled")) {
      await createNotification({
        userId: appointment.customer_id,
        category: "Appointments",
        title: "Your reschedule request was declined",
        message: `Your reschedule request could not be approved. Your original appointment on ${formatDate(appointment.appointment_date)} (${currentTimeLabel}) remains confirmed.${reason ? ` Reason: ${reason}` : ""}`,
        relatedAppointmentId: appointmentId
      });
    }

    if (appointment.customer) {
      const declinedEmail = await rescheduleDeclinedEmail({
        name: appointment.customer.name,
        serviceTitle: appointment.service?.title ?? "your service",
        dateLabel: formatDate(appointment.appointment_date),
        timeLabel: currentTimeLabel,
        reason: reason || undefined,
        appointmentsUrl: `${await getAppUrl()}/account/appointments`
      });
      await sendEmail({
        to: appointment.customer.email,
        ...declinedEmail,
        notificationKey: "appointment_rescheduled",
        userId: appointment.customer_id
      });
    }

    revalidateAppointmentPaths();
    return { success: true };
  }

  if (!(await isSlotWithinWorkingHours(appointment.requested_date, appointment.requested_slot_key))) {
    return { error: "The requested slot is now outside working hours. Reject this request and reschedule to a different slot instead." };
  }

  const { data: blocked } = await supabase
    .from("slot_blocks")
    .select("id")
    .eq("slot_date", appointment.requested_date)
    .eq("slot_key", appointment.requested_slot_key)
    .maybeSingle();
  if (blocked) return { error: "The requested slot is now blocked. Reject this request and reschedule to a different slot instead." };

  if ((await countActiveAppointments(appointment.requested_date, appointment.requested_slot_key, appointmentId)) >= SLOT_CAPACITY) {
    return { error: "The requested slot is now fully booked. Reject this request and reschedule to a different slot instead." };
  }

  const { error } = await supabase
    .from("appointments")
    .update({
      appointment_date: appointment.requested_date,
      slot_key: appointment.requested_slot_key,
      status: "CONFIRMED",
      requested_date: null,
      requested_slot_key: null,
      requested_reason: null,
      updated_at: new Date().toISOString()
    })
    .eq("id", appointmentId);
  if (error) return { error: "Could not update the appointment. Please try again." };

  await supabase.from("appointment_reschedule_history").insert({
    appointment_id: appointmentId,
    previous_date: appointment.appointment_date,
    previous_slot_key: appointment.slot_key,
    new_date: appointment.requested_date,
    new_slot_key: appointment.requested_slot_key,
    changed_by_role: "customer",
    reason: reason || appointment.requested_reason || null
  });

  const requestedTimeLabel = await getSlotLabel(appointment.requested_slot_key);

  if (await isInAppNotificationEnabled("appointment_rescheduled")) {
    await createNotification({
      userId: appointment.customer_id,
      category: "Appointments",
      title: "Your reschedule request was approved",
      message: `Your reschedule request has been approved. Your new appointment time is ${formatDate(appointment.requested_date)} (${requestedTimeLabel}).`,
      relatedAppointmentId: appointmentId
    });
  }

  if (appointment.customer) {
    const approvedEmail = await appointmentRescheduledEmail({
      name: appointment.customer.name,
      serviceTitle: appointment.service?.title ?? "your service",
      dateLabel: formatDate(appointment.requested_date),
      timeLabel: requestedTimeLabel,
      appointmentsUrl: `${await getAppUrl()}/account/appointments`
    });
    await sendEmail({
      to: appointment.customer.email,
      ...approvedEmail,
      notificationKey: "appointment_rescheduled",
      userId: appointment.customer_id
    });
  }

  revalidateAppointmentPaths();
  return { success: true };
}
