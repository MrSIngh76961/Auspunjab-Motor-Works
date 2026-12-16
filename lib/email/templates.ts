import "server-only";
import { getWorkshopProfile } from "@/lib/settings/dal";
import { detailRows, escapeHtml, renderEmailLayout } from "@/lib/email/layout";

export type EmailContent = { subject: string; html: string };

async function brandName() {
  return (await getWorkshopProfile()).name;
}

export async function adminNotificationEmail({
  title,
  message,
  actionLabel,
  actionUrl
}: {
  title: string;
  message: string;
  actionLabel?: string;
  actionUrl?: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `${title} — ${workshopName} Admin`,
    html: await renderEmailLayout({
      preheader: title,
      heading: title,
      bodyHtml: `<p>${escapeHtml(message)}</p>`,
      ctaLabel: actionLabel,
      ctaUrl: actionUrl
    })
  };
}

export async function passwordResetEmail({ name, resetUrl }: { name: string; resetUrl: string }): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Reset your ${workshopName} password`,
    html: await renderEmailLayout({
      preheader: "Reset your password",
      heading: "Reset your password",
      bodyHtml: `<p>Hi ${escapeHtml(name)},</p><p>We received a request to reset the password on your ${escapeHtml(workshopName)} account. This link is valid for 2 hours and can only be used once.</p><p>If you did not request this, you can safely ignore this email — your password will not be changed.</p>`,
      ctaLabel: "Reset password",
      ctaUrl: resetUrl
    })
  };
}

export async function accountActivationEmail({ name, activationUrl }: { name: string; activationUrl: string }): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Set your password to activate your ${workshopName} account`,
    html: await renderEmailLayout({
      preheader: "Set your password to finish creating your account",
      heading: `Welcome, ${escapeHtml(name)}`,
      bodyHtml: `<p>Thanks for booking with ${escapeHtml(workshopName)}. We have created an account for you so you can track this booking and manage future visits from your customer portal.</p><p>Set a password to activate your account. This link is valid for 7 days.</p>`,
      ctaLabel: "Set your password",
      ctaUrl: activationUrl
    })
  };
}

export async function signupOtpEmail({ name, code }: { name: string; code: string }): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `${code} is your ${workshopName} verification code`,
    html: await renderEmailLayout({
      preheader: `Your verification code is ${code}`,
      heading: `Welcome, ${escapeHtml(name)}`,
      bodyHtml:
        `<p>Enter this code to verify your email and finish creating your ${escapeHtml(workshopName)} account. It expires in 10 minutes.</p>` +
        `<div style="margin:22px 0;padding:20px;text-align:center;background:#f7faf6;border:1px solid #e0e9e1;border-radius:12px;"><span style="font-size:32px;font-weight:800;letter-spacing:.3em;color:#17342b;">${escapeHtml(code)}</span></div>` +
        `<p>If you did not create this account, you can safely ignore this email.</p>`
    })
  };
}

export async function bookingRequestReceivedEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  appointmentsUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  appointmentsUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `We've received your booking request — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your booking request has been received",
      heading: "Booking request received",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Thanks for choosing ${escapeHtml(workshopName)}. We've received your booking request and our team will confirm it shortly.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "Requested date", value: dateLabel },
          { label: "Time slot", value: timeLabel }
        ]),
      ctaLabel: "View my appointments",
      ctaUrl: appointmentsUrl
    })
  };
}

export async function appointmentConfirmedEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  appointmentsUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  appointmentsUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your appointment is confirmed — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your appointment has been confirmed",
      heading: "Your appointment is confirmed",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Good news — your appointment with ${escapeHtml(workshopName)} has been confirmed.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "Date", value: dateLabel },
          { label: "Time slot", value: timeLabel }
        ]),
      ctaLabel: "View my appointments",
      ctaUrl: appointmentsUrl
    })
  };
}

export async function appointmentRejectedEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  reason,
  bookUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  reason?: string;
  bookUrl: string;
}): Promise<EmailContent> {
  return {
    subject: `Update on your appointment request — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "We could not confirm your appointment request",
      heading: "We could not confirm your request",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Unfortunately we could not confirm the following appointment request.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "Requested date", value: dateLabel },
          { label: "Time slot", value: timeLabel },
          ...(reason ? [{ label: "Reason", value: reason }] : [])
        ]) +
        `<p>Please choose another date or time, or contact us and we'll help you find a slot that works.</p>`,
      ctaLabel: "Book another time",
      ctaUrl: bookUrl
    })
  };
}

export async function appointmentCancelledEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  reason,
  bookUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  reason?: string;
  bookUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your appointment has been cancelled — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your appointment has been cancelled",
      heading: "Your appointment was cancelled",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Your appointment with ${escapeHtml(workshopName)} has been cancelled.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "Date", value: dateLabel },
          { label: "Time slot", value: timeLabel },
          ...(reason ? [{ label: "Reason", value: reason }] : [])
        ]) +
        `<p>If this was not expected, please contact us or book a new appointment below.</p>`,
      ctaLabel: "Book a new appointment",
      ctaUrl: bookUrl
    })
  };
}

export async function appointmentRescheduledEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  appointmentsUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  appointmentsUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your appointment has been rescheduled — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your appointment has a new date and time",
      heading: "Your appointment has been rescheduled",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Your appointment with ${escapeHtml(workshopName)} has a new date and time.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "New date", value: dateLabel },
          { label: "New time slot", value: timeLabel }
        ]),
      ctaLabel: "View my appointments",
      ctaUrl: appointmentsUrl
    })
  };
}

export async function rescheduleDeclinedEmail({
  name,
  serviceTitle,
  dateLabel,
  timeLabel,
  reason,
  appointmentsUrl
}: {
  name: string;
  serviceTitle: string;
  dateLabel: string;
  timeLabel: string;
  reason?: string;
  appointmentsUrl: string;
}): Promise<EmailContent> {
  return {
    subject: `Update on your reschedule request — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your reschedule request was declined",
      heading: "Your reschedule request was declined",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>We could not approve your reschedule request. Your original appointment below remains confirmed.</p>` +
        detailRows([
          { label: "Service", value: serviceTitle },
          { label: "Date", value: dateLabel },
          { label: "Time slot", value: timeLabel },
          ...(reason ? [{ label: "Reason", value: reason }] : [])
        ]),
      ctaLabel: "View my appointments",
      ctaUrl: appointmentsUrl
    })
  };
}

export async function serviceCompletedEmail({
  name,
  serviceTitle,
  appointmentsUrl
}: {
  name: string;
  serviceTitle: string;
  appointmentsUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your service is complete — ${serviceTitle}`,
    html: await renderEmailLayout({
      preheader: "Your vehicle is ready",
      heading: "Your service is complete",
      bodyHtml: `<p>Hi ${escapeHtml(name)},</p><p>Great news — your ${escapeHtml(serviceTitle)} service at ${escapeHtml(workshopName)} is complete and your vehicle is ready.</p>`,
      ctaLabel: "View my appointments",
      ctaUrl: appointmentsUrl
    })
  };
}

export async function serviceCompletedWithInvoiceEmail({
  name,
  serviceTitle,
  invoiceNumber,
  amountLabel,
  invoicesUrl
}: {
  name: string;
  serviceTitle: string;
  invoiceNumber: string;
  amountLabel: string;
  invoicesUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your service is complete — invoice ${invoiceNumber}`,
    html: await renderEmailLayout({
      preheader: "Your vehicle is ready, and your invoice is available",
      heading: "Your service is complete",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Great news — your ${escapeHtml(serviceTitle)} service at ${escapeHtml(workshopName)} is complete and your vehicle is ready. An invoice has also been created for this service.</p>` +
        detailRows([
          { label: "Invoice", value: invoiceNumber },
          { label: "Amount due", value: amountLabel }
        ]) +
        `<p>Payment is handled in person at the workshop.</p>`,
      ctaLabel: "View invoice",
      ctaUrl: invoicesUrl
    })
  };
}

export async function invoiceCreatedEmail({
  name,
  invoiceNumber,
  amountLabel,
  serviceTitle,
  invoicesUrl
}: {
  name: string;
  invoiceNumber: string;
  amountLabel: string;
  serviceTitle: string;
  invoicesUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `New invoice ${invoiceNumber} — ${amountLabel}`,
    html: await renderEmailLayout({
      preheader: "A new invoice has been created for your service",
      heading: "New invoice",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>An invoice has been created for your recent service at ${escapeHtml(workshopName)}.</p>` +
        detailRows([
          { label: "Invoice", value: invoiceNumber },
          { label: "Service", value: serviceTitle },
          { label: "Amount due", value: amountLabel }
        ]) +
        `<p>Payment is handled in person at the workshop.</p>`,
      ctaLabel: "View invoice",
      ctaUrl: invoicesUrl
    })
  };
}

export async function quotationCreatedEmail({
  name,
  quoteNumber,
  amountLabel,
  serviceTitle
}: {
  name: string;
  quoteNumber: string;
  amountLabel: string;
  serviceTitle: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Your quote ${quoteNumber} — ${amountLabel}`,
    html: await renderEmailLayout({
      preheader: "A quotation is ready for your review",
      heading: "Your quotation",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Here's a quotation for the work discussed at ${escapeHtml(workshopName)}. This is an estimate only — nothing is payable yet.</p>` +
        detailRows([
          { label: "Quote", value: quoteNumber },
          { label: "Service", value: serviceTitle },
          { label: "Estimated total", value: amountLabel }
        ]) +
        `<p>Let us know if you'd like to go ahead and we'll turn this into an invoice.</p>`
    })
  };
}

export async function overdueInvoiceReminderEmail({
  name,
  invoiceNumber,
  amountLabel,
  daysOverdue,
  invoicesUrl
}: {
  name: string;
  invoiceNumber: string;
  amountLabel: string;
  daysOverdue: number;
  invoicesUrl: string;
}): Promise<EmailContent> {
  const workshopName = await brandName();
  return {
    subject: `Reminder: invoice ${invoiceNumber} is still outstanding`,
    html: await renderEmailLayout({
      preheader: "This invoice is still awaiting payment",
      heading: "Payment reminder",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>This is a friendly reminder that the following invoice from ${escapeHtml(workshopName)} is still outstanding.</p>` +
        detailRows([
          { label: "Invoice", value: invoiceNumber },
          { label: "Amount due", value: amountLabel },
          { label: "Outstanding for", value: `${daysOverdue} days` }
        ]) +
        `<p>Payment is handled in person at the workshop. If you've already paid, please disregard this email.</p>`,
      ctaLabel: "View invoice",
      ctaUrl: invoicesUrl
    })
  };
}

export async function paymentReceiptEmail({
  name,
  invoiceNumber,
  amountLabel,
  paymentMethod,
  invoicesUrl
}: {
  name: string;
  invoiceNumber: string;
  amountLabel: string;
  paymentMethod: string;
  invoicesUrl: string;
}): Promise<EmailContent> {
  return {
    subject: `Payment received — ${invoiceNumber}`,
    html: await renderEmailLayout({
      preheader: "Thank you for your payment",
      heading: "Payment received",
      bodyHtml:
        `<p>Hi ${escapeHtml(name)},</p><p>Thank you — we've received your payment. This email is your receipt.</p>` +
        detailRows([
          { label: "Invoice", value: invoiceNumber },
          { label: "Amount paid", value: amountLabel },
          { label: "Payment method", value: paymentMethod }
        ]),
      ctaLabel: "View invoice",
      ctaUrl: invoicesUrl
    })
  };
}
