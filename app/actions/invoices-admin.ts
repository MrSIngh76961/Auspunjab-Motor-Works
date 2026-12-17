"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminSection, verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { createNotification, notifyAllAdmins } from "@/lib/notifications/create";
import { sendEmail } from "@/lib/email/send";
import { invoiceCreatedEmail, paymentReceiptEmail, quotationCreatedEmail } from "@/lib/email/templates";
import { sendAccountActivationLink } from "@/lib/activation/dal";
import { getAppUrl } from "@/lib/email/util";
import { isInAppNotificationEnabled } from "@/lib/settings/dal";
import { normalizeRego } from "@/lib/vehicles/rego";
import { EMAIL_RE } from "@/lib/validation";
import { getInvoiceByIdAdmin } from "@/lib/invoices/dal";
import { renderInvoicePdfBuffer } from "@/lib/pdf/render-invoice";

export type InvoiceActionState = { error?: string; success?: boolean; invoiceId?: string } | undefined;

const PAYMENT_METHODS = ["Cash", "EFTPOS", "Card", "Bank Transfer", "Other"];
const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"];
const MAX_INVOICE_AMOUNT = 1_000_000;

export async function createInvoiceForAppointment(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "create");

  const appointmentId = String(formData.get("appointmentId") ?? "");
  const amount = Number(formData.get("amount"));

  if (!appointmentId) return { error: "Choose an appointment." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a valid amount." };

  const supabase = createServiceClient();

  const { data: appointment } = await supabase
    .from("appointments")
    .select("id, customer_id, status, users(name, email), services(title)")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!appointment) return { error: "Appointment not found." };
  if (appointment.status !== "COMPLETED") return { error: "Only completed appointments can be invoiced." };

  const { data: existing } = await supabase.from("invoices").select("id").eq("appointment_id", appointmentId).maybeSingle();
  if (existing) return { error: "This appointment already has an invoice." };

  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({ appointment_id: appointmentId, customer_id: appointment.customer_id, amount })
    .select("id, invoice_no")
    .single();
  if (error || !invoice) return { error: "Could not create the invoice. Please try again." };

  if (await isInAppNotificationEnabled("invoice_generated")) {
    await createNotification({
      userId: appointment.customer_id,
      category: "Invoices",
      title: "New invoice",
      message: `An invoice of $${amount.toFixed(2)} has been created for your service.`
    });
  }

  const customer = appointment.users as unknown as { name: string; email: string } | null;
  const service = appointment.services as unknown as { title: string } | null;
  if (customer) {
    const invoiceEmail = await invoiceCreatedEmail({
      name: customer.name,
      invoiceNumber: `INV-${invoice.invoice_no}`,
      amountLabel: `$${amount.toFixed(2)}`,
      serviceTitle: service?.title ?? "your service",
      invoicesUrl: `${await getAppUrl()}/account/invoices?focus=${invoice.id}`
    });
    await sendEmail({ to: customer.email, ...invoiceEmail, notificationKey: "invoice_generated", userId: appointment.customer_id });
  }

  revalidatePath("/admin/invoices");
  return { success: true };
}

export async function markInvoicePaid(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "update");

  const invoiceId = String(formData.get("invoiceId") ?? "");
  const paymentMethod = String(formData.get("paymentMethod") ?? "");
  const rawSplits = String(formData.get("splits") ?? "").trim();

  if (!invoiceId) return { error: "Missing invoice." };

  let parsedSplits: { paymentMethod: string; amount: number }[] | null = null;
  if (rawSplits) {
    try {
      const candidate = JSON.parse(rawSplits);
      if (!Array.isArray(candidate) || candidate.length < 2 || candidate.length > 4) {
        return { error: "Split payment must have between 2 and 4 parts." };
      }
      parsedSplits = candidate.map((row) => ({
        paymentMethod: String(row?.paymentMethod ?? ""),
        amount: Math.round(Number(row?.amount) * 100) / 100
      }));
      for (const row of parsedSplits) {
        if (!PAYMENT_METHODS.includes(row.paymentMethod)) return { error: "Choose a valid payment method for every split." };
        if (!Number.isFinite(row.amount) || row.amount <= 0) return { error: "Each split amount must be greater than $0.00." };
      }
    } catch {
      return { error: "Invalid split payment details." };
    }
  } else if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { error: "Choose a payment method." };
  }

  const supabase = createServiceClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, invoice_no, amount, status, doc_type, customer_id, users(name, email)")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) return { error: "Invoice not found." };
  if (invoice.doc_type === "QUOTE") return { error: "A quotation can't be marked paid — convert it to an invoice first." };
  if (invoice.status === "PAID") return { error: "This invoice has already been paid." };

  const invoiceCents = Math.round(Number(invoice.amount) * 100);
  if (parsedSplits) {
    const splitCents = parsedSplits.reduce((sum, s) => sum + Math.round(s.amount * 100), 0);
    if (splitCents !== invoiceCents) {
      return { error: `Split amounts must add up to $${Number(invoice.amount).toFixed(2)}.` };
    }
  }

  const transactionRows = parsedSplits
    ? parsedSplits.map((s) => ({ invoice_id: invoiceId, amount: s.amount, payment_method: s.paymentMethod }))
    : [{ invoice_id: invoiceId, amount: invoice.amount, payment_method: paymentMethod }];

  const { error: transactionError } = await supabase.from("transactions").insert(transactionRows);
  if (transactionError) return { error: "Could not record the payment. Please try again." };

  const methodSummary = parsedSplits
    ? parsedSplits.map((s) => `${s.paymentMethod} ($${s.amount.toFixed(2)})`).join(" + ")
    : paymentMethod;

  const { error: invoiceError } = await supabase
    .from("invoices")
    .update({ status: "PAID", updated_at: new Date().toISOString() })
    .eq("id", invoiceId);
  if (invoiceError) return { error: "Payment recorded, but the invoice status could not be updated." };

  if (await isInAppNotificationEnabled("payment_receipt")) {
    await createNotification({
      userId: invoice.customer_id,
      category: "Invoices",
      title: "Payment received",
      message: `We've received your payment of $${Number(invoice.amount).toFixed(2)} (${methodSummary}). Thank you.`
    });
  }

  const customer = invoice.users as unknown as { name: string; email: string } | null;
  if (customer) {
    const receiptEmail = await paymentReceiptEmail({
      name: customer.name,
      invoiceNumber: `INV-${invoice.invoice_no}`,
      amountLabel: `$${Number(invoice.amount).toFixed(2)}`,
      paymentMethod: methodSummary,
      invoicesUrl: `${await getAppUrl()}/account/invoices?focus=${invoice.id}`
    });
    await sendEmail({ to: customer.email, ...receiptEmail, notificationKey: "payment_receipt", userId: invoice.customer_id });
  }

  await notifyAllAdmins({
    category: "Invoices",
    title: "Payment received",
    message: `${customer?.name ?? "A customer"} paid $${Number(invoice.amount).toFixed(2)} via ${methodSummary} for INV-${invoice.invoice_no}.`,
    notificationKey: "payment_received",
    actionPath: "/admin/transactions",
    resource: "invoices"
  });

  revalidatePath("/admin/invoices");
  revalidatePath("/admin/transactions");
  return { success: true };
}

// --- Manual / walk-in invoice ------------------------------------------------

export type CustomerLookup =
  | { found: false }
  | { found: true; id: string; isAdmin: boolean; name: string; phone: string | null };

export async function lookupCustomerByEmail(email: string): Promise<CustomerLookup> {
  await verifyAdminSection("invoices");
  const value = email.trim().toLowerCase();
  if (!EMAIL_RE.test(value)) return { found: false };

  const supabase = createServiceClient();
  const { data } = await supabase.from("users").select("id, name, phone, role").eq("email", value).maybeSingle();
  if (!data) return { found: false };
  return { found: true, id: data.id, isAdmin: data.role === "admin", name: data.name, phone: data.phone };
}

export type VehicleLookup =
  | { found: false }
  | {
      found: true;
      make: string;
      model: string;
      year: number | null;
      fuel_type: string;
      odometer_reading: number | null;
      ownerId: string | null;
      ownerName: string;
      ownerEmail: string | null;
    };

export async function lookupVehicleByRego(rego: string): Promise<VehicleLookup> {
  await verifyAdminSection("invoices");
  const value = normalizeRego(rego);
  if (value.length < 2) return { found: false };

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("vehicles")
    .select("make, model, year, fuel_type, odometer_reading, users(id, name, email)")
    .eq("registration_number", value)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return { found: false };

  const owner = data.users as unknown as { id: string; name: string; email: string | null } | null;
  return {
    found: true,
    make: data.make,
    model: data.model,
    year: data.year === null ? null : Number(data.year),
    fuel_type: data.fuel_type,
    odometer_reading: data.odometer_reading === null ? null : Number(data.odometer_reading),
    ownerId: owner?.id ?? null,
    ownerName: owner?.name ?? "Unknown",
    ownerEmail: owner?.email ?? null
  };
}

/** Total invoices ever billed to this customer — used to surface a loyalty-milestone hint while the admin is creating a new one. */
export async function getCustomerServiceCount(customerId: string): Promise<number> {
  await verifyAdminSection("invoices");
  const supabase = createServiceClient();
  const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true }).eq("customer_id", customerId);
  return count ?? 0;
}

export type CustomerSuggestion = { id: string; name: string; email: string; phone: string | null };

/** Typeahead matches for the email field, so the admin can pick an existing customer instead of typing the full address. */
export async function searchCustomersByEmail(query: string): Promise<CustomerSuggestion[]> {
  await verifyAdminSection("invoices");
  const value = query.trim().toLowerCase();
  if (value.length < 2) return [];

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("users")
    .select("id, name, email, phone")
    .eq("role", "customer")
    .not("email", "is", null)
    .ilike("email", `%${value}%`)
    .order("email")
    .limit(6);

  return (data ?? []).map((u) => ({ id: u.id, name: u.name, email: u.email as string, phone: u.phone }));
}

export type CustomerVehicle = {
  id: string;
  registration_number: string;
  make: string;
  model: string;
  year: number | null;
  fuel_type: string;
  odometer_reading: number | null;
};

/** All vehicles on file for a customer, used to auto-fill or offer a picker once that customer is chosen by email. */
export async function getCustomerVehicles(customerId: string): Promise<CustomerVehicle[]> {
  await verifyAdminSection("invoices");
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("vehicles")
    .select("id, registration_number, make, model, year, fuel_type, odometer_reading")
    .eq("customer_id", customerId)
    .is("deleted_at", null)
    .order("is_primary", { ascending: false });

  return (data ?? []).map((v) => ({
    id: v.id,
    registration_number: v.registration_number,
    make: v.make,
    model: v.model,
    year: v.year === null ? null : Number(v.year),
    fuel_type: v.fuel_type,
    odometer_reading: v.odometer_reading === null ? null : Number(v.odometer_reading)
  }));
}

export type VehicleSuggestion = {
  id: string;
  registration_number: string;
  make: string;
  model: string;
  year: number | null;
  fuel_type: string;
  odometer_reading: number | null;
  ownerId: string;
  ownerName: string;
  ownerEmail: string | null;
  ownerPhone: string | null;
};

/** Typeahead matches for the rego field. Picking one is a stronger signal than the email field — a plate identifies exactly one owner. */
export async function searchVehiclesByRego(query: string): Promise<VehicleSuggestion[]> {
  await verifyAdminSection("invoices");
  const value = normalizeRego(query);
  if (value.length < 2) return [];

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("vehicles")
    .select("id, registration_number, make, model, year, fuel_type, odometer_reading, users(id, name, email, phone)")
    .ilike("registration_number", `%${value}%`)
    .is("deleted_at", null)
    .order("registration_number")
    .limit(6);

  return (data ?? []).map((v) => {
    const owner = v.users as unknown as { id: string; name: string; email: string | null; phone: string | null } | null;
    return {
      id: v.id,
      registration_number: v.registration_number,
      make: v.make,
      model: v.model,
      year: v.year === null ? null : Number(v.year),
      fuel_type: v.fuel_type,
      odometer_reading: v.odometer_reading === null ? null : Number(v.odometer_reading),
      ownerId: owner?.id ?? "",
      ownerName: owner?.name ?? "Unknown",
      ownerEmail: owner?.email ?? null,
      ownerPhone: owner?.phone ?? null
    };
  });
}

export type InvoiceServiceLine = {
  serviceId: string | null;
  customTitle?: string;
  amount: number;
  quantity?: number;
  discountPercent?: number;
};

function isValidLine(i: InvoiceServiceLine): boolean {
  if (!i || !Number.isFinite(i.amount) || i.amount <= 0) return false;
  if (i.quantity !== undefined && (!Number.isFinite(i.quantity) || i.quantity <= 0)) return false;
  if (i.discountPercent !== undefined && (!Number.isFinite(i.discountPercent) || i.discountPercent < 0 || i.discountPercent > 100)) {
    return false;
  }
  if (typeof i.serviceId === "string" && i.serviceId) return true;
  return typeof i.customTitle === "string" && i.customTitle.trim().length > 0;
}

/** The amount actually billed for a line: unit price × quantity, after its discount. */
function billedAmount(i: InvoiceServiceLine): number {
  return Math.round(i.amount * (i.quantity ?? 1) * (1 - (i.discountPercent ?? 0) / 100) * 100) / 100;
}

/** Parses the GST checkbox + percent fields, returning the validated percent to apply (0 when GST is off). */
function parseGstPercent(formData: FormData): number | { error: string } {
  const gstEnabled = formData.get("gstEnabled") === "true";
  if (!gstEnabled) return 0;
  const gstPercent = Number(formData.get("gstPercent"));
  if (!Number.isFinite(gstPercent) || gstPercent < 0 || gstPercent > 100) return { error: "Enter a valid GST percentage." };
  return gstPercent;
}

function capitalizeFirst(s: string): string {
  return s.length > 0 ? s[0].toUpperCase() + s.slice(1) : s;
}

function lineTitle(i: InvoiceServiceLine, titleById: Map<string, string>): string {
  return i.serviceId ? titleById.get(i.serviceId)! : capitalizeFirst((i.customTitle ?? "").trim());
}

export async function createManualInvoice(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "create");

  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const email = emailRaw === "" ? null : emailRaw;
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const rego = normalizeRego(String(formData.get("registrationNumber") ?? ""));
  const make = String(formData.get("make") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const yearRaw = String(formData.get("year") ?? "").trim();
  const year = yearRaw === "" ? null : Number(formData.get("year"));
  const fuelType = String(formData.get("fuelType") ?? "Petrol");
  const odometerRaw = String(formData.get("odometerReading") ?? "").trim();
  const odometer = odometerRaw === "" ? NaN : Number(odometerRaw);
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const invoiceDate = String(formData.get("invoiceDate") ?? "").trim();
  const docType = formData.get("docType") === "QUOTE" ? "QUOTE" : "INVOICE";

  let items: InvoiceServiceLine[];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "Choose at least one service." };
  }

  if (email !== null && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (name.length < 2) return { error: "Enter the customer's name." };
  if ((phone.match(/\d/g) ?? []).length < 6) return { error: "Enter a valid phone number." };
  if (rego.length < 2) return { error: "Enter the vehicle registration number." };
  if (!Number.isFinite(odometer) || odometer < 0) return { error: "Enter the kilometers driven." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate)) return { error: "Enter a valid invoice date." };
  if (!Array.isArray(items) || items.length === 0 || items.some((i) => !isValidLine(i))) {
    return { error: "Add at least one service with a valid amount." };
  }

  // Quotations are a GST-free estimate — never apply GST regardless of what the form sent.
  const gstPercent = docType === "QUOTE" ? 0 : parseGstPercent(formData);
  if (typeof gstPercent === "object") return gstPercent;

  const postDiscount = items.reduce((sum, i) => sum + billedAmount(i), 0);
  const amount = Math.round(postDiscount * (1 + gstPercent / 100) * 100) / 100;
  if (amount > MAX_INVOICE_AMOUNT) return { error: "That amount looks too large. Please check it." };

  const supabase = createServiceClient();

  const serviceIds = [...new Set(items.map((i) => i.serviceId).filter((id): id is string => typeof id === "string" && id.length > 0))];
  const { data: services } =
    serviceIds.length > 0
      ? await supabase.from("services").select("id, title").in("id", serviceIds).eq("status", "Active").is("deleted_at", null)
      : { data: [] };
  const titleById = new Map((services ?? []).map((s) => [s.id, s.title as string]));
  if (titleById.size !== serviceIds.length) return { error: "One or more selected services are no longer available." };

  // Look up (don't create) the customer and the vehicle first, and settle every
  // ownership conflict BEFORE writing anything, so a rego clash never leaves an
  // orphan customer row behind.
  let existingUser: { id: string; role: string } | null = null;
  if (email) {
    const { data } = await supabase.from("users").select("id, role").eq("email", email).maybeSingle();
    existingUser = data;
  }

  const { data: existingVehicle } = await supabase
    .from("vehicles")
    .select("id, customer_id")
    .eq("registration_number", rego)
    .is("deleted_at", null)
    .maybeSingle();

  if (existingVehicle) {
    if (email && existingUser && existingVehicle.customer_id !== existingUser.id) {
      return { error: "This registration is on another customer's account. Use that customer's email instead." };
    }
    // No email given — fall back to the vehicle's owner on file so a repeat
    // walk-in with the same rego reuses their existing customer record.
    if (!email) {
      const { data: owner } = await supabase.from("users").select("id, role").eq("id", existingVehicle.customer_id).maybeSingle();
      existingUser = owner;
    }
  }
  if (existingUser?.role === "admin") return { error: "This email address belongs to an admin and can't be invoiced." };

  if (!existingVehicle) {
    if (make.length < 1 || model.length < 1) return { error: "Enter the vehicle make and model." };
    if (year !== null && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1)) {
      return { error: "Enter a valid vehicle year." };
    }
    if (!FUEL_TYPES.includes(fuelType)) return { error: "Choose a valid fuel type." };
  }

  // All checks passed — now the writes.
  let customerId: string;
  let isNewAccount = false;
  if (existingUser) {
    customerId = existingUser.id;
    await supabase.from("users").update({ name, phone }).eq("id", customerId);
  } else {
    const { data: created, error } = await supabase
      .from("users")
      .insert({ name, email, phone, password_hash: null })
      .select("id")
      .single();
    if (error || !created) return { error: "Could not create the customer record. Please try again." };
    customerId = created.id;
    isNewAccount = true;
  }

  let vehicleId: string;
  if (existingVehicle) {
    vehicleId = existingVehicle.id;
    await supabase.from("vehicles").update({ odometer_reading: odometer }).eq("id", vehicleId);
  } else {
    const { count } = await supabase
      .from("vehicles")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .is("deleted_at", null);

    const { data: createdVehicle, error } = await supabase
      .from("vehicles")
      .insert({
        customer_id: customerId,
        make,
        model,
        year,
        registration_number: rego,
        fuel_type: fuelType,
        odometer_reading: odometer,
        is_primary: (count ?? 0) === 0
      })
      .select("id")
      .single();
    if (error || !createdVehicle) return { error: "Could not save the vehicle details. Please try again." };
    vehicleId = createdVehicle.id;
  }

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      appointment_id: null,
      customer_id: customerId,
      vehicle_id: vehicleId,
      service_id: items[0].serviceId,
      amount,
      gst_percent: gstPercent,
      doc_type: docType,
      notes,
      created_at: invoiceDate
    })
    .select("id, invoice_no")
    .single();
  if (invoiceError || !invoice) return { error: docType === "QUOTE" ? "Could not create the quotation. Please try again." : "Could not create the invoice. Please try again." };

  const { error: itemsError } = await supabase.from("invoice_items").insert(
    items.map((i) => ({
      invoice_id: invoice.id,
      service_id: i.serviceId,
      title: lineTitle(i, titleById),
      amount: i.amount,
      quantity: i.quantity ?? 1,
      discount_percent: i.discountPercent ?? 0
    }))
  );
  if (itemsError) {
    return { error: docType === "QUOTE" ? "Quotation created, but the service lines could not be saved." : "Invoice created, but the service lines could not be saved." };
  }

  const notificationKey = docType === "QUOTE" ? "quotation_generated" : "invoice_generated";
  if (await isInAppNotificationEnabled(notificationKey)) {
    await createNotification({
      userId: customerId,
      category: "Invoices",
      title: docType === "QUOTE" ? "New quotation" : "New invoice",
      message:
        docType === "QUOTE"
          ? `A quotation of $${amount.toFixed(2)} is ready for your review.`
          : `An invoice of $${amount.toFixed(2)} has been created for your service.`
    });
  }

  if (email) {
    const appUrl = await getAppUrl();

    if (isNewAccount) await sendAccountActivationLink(customerId, name, email);

    const serviceTitle = items.length > 1 ? `${items.length} services` : lineTitle(items[0], titleById);
    if (docType === "QUOTE") {
      const quoteEmail = await quotationCreatedEmail({
        name,
        quoteNumber: `QUO-${invoice.invoice_no}`,
        amountLabel: `$${amount.toFixed(2)}`,
        serviceTitle
      });
      await sendEmail({ to: email, ...quoteEmail, notificationKey: "quotation_generated", userId: customerId });
    } else {
      const invoiceEmail = await invoiceCreatedEmail({
        name,
        invoiceNumber: `INV-${invoice.invoice_no}`,
        amountLabel: `$${amount.toFixed(2)}`,
        serviceTitle,
        invoicesUrl: `${appUrl}/account/invoices?focus=${invoice.id}`
      });
      await sendEmail({ to: email, ...invoiceEmail, notificationKey: "invoice_generated", userId: customerId });
    }
  }

  revalidatePath("/admin/invoices");
  return { success: true };
}

export async function updateManualInvoice(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "update");

  const invoiceId = String(formData.get("invoiceId") ?? "");
  if (!invoiceId) return { error: "Missing invoice." };

  const supabase = createServiceClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, status, doc_type, appointment_id, vehicle_id, customer_id, converted_to_invoice_id, users(password_hash)")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) return { error: "Invoice not found." };
  if (invoice.status !== "OUTSTANDING") return { error: "Only outstanding invoices can be edited." };
  if (invoice.converted_to_invoice_id) return { error: "This quotation has already been converted and can't be edited." };
  if (invoice.appointment_id || !invoice.vehicle_id) return { error: "This invoice can't be edited here." };

  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const email = emailRaw === "" ? null : emailRaw;
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const rego = normalizeRego(String(formData.get("registrationNumber") ?? ""));
  const make = String(formData.get("make") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const yearRaw = String(formData.get("year") ?? "").trim();
  const year = yearRaw === "" ? null : Number(formData.get("year"));
  const fuelType = String(formData.get("fuelType") ?? "Petrol");
  const odometerRaw = String(formData.get("odometerReading") ?? "").trim();
  const odometer = odometerRaw === "" ? NaN : Number(odometerRaw);
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const invoiceDate = String(formData.get("invoiceDate") ?? "").trim();

  let items: InvoiceServiceLine[];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "Choose at least one service." };
  }

  const hasLogin = (invoice.users as unknown as { password_hash: string | null } | null)?.password_hash != null;
  if (email === null && hasLogin) return { error: "This customer has a login account — an email is required." };
  if (email !== null && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (name.length < 2) return { error: "Enter the customer's name." };
  if ((phone.match(/\d/g) ?? []).length < 6) return { error: "Enter a valid phone number." };
  if (!rego) return { error: "Enter the vehicle registration number." };
  if (make.length < 1 || model.length < 1) return { error: "Enter the vehicle make and model." };
  if (year !== null && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1)) {
    return { error: "Enter a valid vehicle year." };
  }
  if (!FUEL_TYPES.includes(fuelType)) return { error: "Choose a valid fuel type." };
  if (!Number.isFinite(odometer) || odometer < 0) return { error: "Enter the kilometers driven." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(invoiceDate)) return { error: "Enter a valid invoice date." };
  if (!Array.isArray(items) || items.length === 0 || items.some((i) => !isValidLine(i))) {
    return { error: "Add at least one service with a valid amount." };
  }

  // A quotation stays GST-free even on edit — GST only gets added once it's converted to a real invoice.
  const gstPercent = invoice.doc_type === "QUOTE" ? 0 : parseGstPercent(formData);
  if (typeof gstPercent === "object") return gstPercent;

  const postDiscount = items.reduce((sum, i) => sum + billedAmount(i), 0);
  const amount = Math.round(postDiscount * (1 + gstPercent / 100) * 100) / 100;
  if (amount > MAX_INVOICE_AMOUNT) return { error: "That amount looks too large. Please check it." };

  const serviceIds = [...new Set(items.map((i) => i.serviceId).filter((id): id is string => typeof id === "string" && id.length > 0))];
  const { data: services } =
    serviceIds.length > 0
      ? await supabase.from("services").select("id, title").in("id", serviceIds).eq("status", "Active").is("deleted_at", null)
      : { data: [] };
  const titleById = new Map((services ?? []).map((s) => [s.id, s.title as string]));
  if (titleById.size !== serviceIds.length) return { error: "One or more selected services are no longer available." };

  if (email) {
    const { data: conflict } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
    if (conflict && conflict.id !== invoice.customer_id) return { error: "That email belongs to another customer." };
  }

  // Changing the rego can point this invoice at a different vehicle record entirely (another
  // car on the same customer's account, or a brand-new one) rather than renaming the one it
  // already has — renaming in place would rewrite the plate on every past invoice/appointment
  // that still references that same vehicle row.
  const { data: regoMatch } = await supabase
    .from("vehicles")
    .select("id, customer_id")
    .eq("registration_number", rego)
    .is("deleted_at", null)
    .maybeSingle();
  if (regoMatch && regoMatch.id !== invoice.vehicle_id && regoMatch.customer_id !== invoice.customer_id) {
    return { error: "This registration is on another customer's account." };
  }

  await supabase.from("users").update({ name, email, phone }).eq("id", invoice.customer_id);

  let vehicleId = invoice.vehicle_id;
  if (!regoMatch) {
    const { data: createdVehicle, error: vehicleError } = await supabase
      .from("vehicles")
      .insert({ customer_id: invoice.customer_id, make, model, year, registration_number: rego, fuel_type: fuelType, odometer_reading: odometer })
      .select("id")
      .single();
    if (vehicleError || !createdVehicle) return { error: "Could not save the vehicle record. Please try again." };
    vehicleId = createdVehicle.id;
  } else {
    vehicleId = regoMatch.id;
    await supabase
      .from("vehicles")
      .update({ make, model, year, fuel_type: fuelType, odometer_reading: odometer })
      .eq("id", vehicleId);
  }

  const { error: deleteItemsError } = await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
  if (deleteItemsError) return { error: "Could not update the service lines. Please try again." };

  const { error: itemsError } = await supabase.from("invoice_items").insert(
    items.map((i) => ({
      invoice_id: invoiceId,
      service_id: i.serviceId,
      title: lineTitle(i, titleById),
      amount: i.amount,
      quantity: i.quantity ?? 1,
      discount_percent: i.discountPercent ?? 0
    }))
  );
  if (itemsError) return { error: "Could not save the updated service lines. Please try again." };

  const { error: invoiceError } = await supabase
    .from("invoices")
    .update({
      service_id: items[0].serviceId,
      vehicle_id: vehicleId,
      amount,
      gst_percent: gstPercent,
      notes,
      created_at: invoiceDate,
      updated_at: new Date().toISOString()
    })
    .eq("id", invoiceId);
  if (invoiceError) return { error: "Could not update the invoice. Please try again." };

  revalidatePath("/admin/invoices");
  return { success: true };
}

export async function deleteInvoice(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "delete");

  const invoiceId = String(formData.get("invoiceId") ?? "");
  if (!invoiceId) return { error: "Missing invoice." };

  const supabase = createServiceClient();
  const { data: invoice } = await supabase.from("invoices").select("id").eq("id", invoiceId).maybeSingle();
  if (!invoice) return { error: "Invoice not found." };

  // A quotation this invoice was converted from points at it -- clear that link first so the
  // quotation survives on its own (as if never converted) instead of blocking the delete with
  // a foreign-key error.
  await supabase.from("invoices").update({ converted_to_invoice_id: null }).eq("converted_to_invoice_id", invoiceId);

  // Payment records aren't cascade-deleted by default (they're a financial trail), but this is
  // an explicit admin-initiated delete, so clear out any transaction tied to it too.
  await supabase.from("transactions").delete().eq("invoice_id", invoiceId);

  // invoice_items cascade-delete automatically.
  const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
  if (error) return { error: "Could not delete this invoice. Please try again." };

  revalidatePath("/admin/invoices");
  revalidatePath("/admin/transactions");
  return { success: true };
}

// --- Quotations ---------------------------------------------------------------

/**
 * Turns a quotation into a real tax invoice: copies the customer/vehicle/line-items across into a
 * brand-new invoice row (the quote itself is never mutated into one — it's stamped with a pointer
 * to the invoice it became, so it stays around as a record of what was converted).
 */
export async function convertQuoteToInvoice(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "create");

  const quoteId = String(formData.get("quoteId") ?? "");
  if (!quoteId) return { error: "Missing quotation." };

  const supabase = createServiceClient();
  const { data: quote } = await supabase
    .from("invoices")
    .select(
      "id, doc_type, converted_to_invoice_id, customer_id, vehicle_id, service_id, notes, invoice_items(service_id, title, amount, quantity, discount_percent), users(name, email)"
    )
    .eq("id", quoteId)
    .maybeSingle();
  if (!quote) return { error: "Quotation not found." };
  if (quote.doc_type !== "QUOTE") return { error: "Only quotations can be converted." };
  if (quote.converted_to_invoice_id) return { error: "This quotation has already been converted." };

  const items = (quote.invoice_items ?? []) as { service_id: string | null; title: string; amount: number; quantity: number; discount_percent: number }[];
  if (items.length === 0) return { error: "This quotation has no line items to convert." };
  const amount =
    Math.round(items.reduce((sum, i) => sum + i.amount * i.quantity * (1 - i.discount_percent / 100), 0) * 100) / 100;

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      appointment_id: null,
      customer_id: quote.customer_id,
      vehicle_id: quote.vehicle_id,
      service_id: quote.service_id,
      amount,
      gst_percent: 0,
      doc_type: "INVOICE",
      notes: quote.notes
    })
    .select("id, invoice_no")
    .single();
  if (invoiceError || !invoice) return { error: "Could not create the invoice. Please try again." };

  const { error: itemsError } = await supabase.from("invoice_items").insert(
    items.map((i) => ({
      invoice_id: invoice.id,
      service_id: i.service_id,
      title: i.title,
      amount: i.amount,
      quantity: i.quantity,
      discount_percent: i.discount_percent
    }))
  );
  if (itemsError) return { error: "Invoice created, but the service lines could not be copied." };

  const { error: convertError } = await supabase
    .from("invoices")
    .update({ converted_to_invoice_id: invoice.id, updated_at: new Date().toISOString() })
    .eq("id", quoteId);
  if (convertError) return { error: "Invoice created, but the quotation could not be marked as converted." };

  const customer = quote.users as unknown as { name: string; email: string | null } | null;
  if (await isInAppNotificationEnabled("invoice_generated")) {
    await createNotification({
      userId: quote.customer_id,
      category: "Invoices",
      title: "New invoice",
      message: `An invoice of $${amount.toFixed(2)} has been created for your service.`
    });
  }
  if (customer?.email) {
    const invoiceEmail = await invoiceCreatedEmail({
      name: customer.name,
      invoiceNumber: `INV-${invoice.invoice_no}`,
      amountLabel: `$${amount.toFixed(2)}`,
      serviceTitle: items.length > 1 ? `${items.length} services` : items[0].title,
      invoicesUrl: `${await getAppUrl()}/account/invoices?focus=${invoice.id}`
    });
    await sendEmail({ to: customer.email, ...invoiceEmail, notificationKey: "invoice_generated", userId: quote.customer_id });
  }

  revalidatePath("/admin/invoices");
  return { success: true, invoiceId: invoice.id };
}

export async function sendInvoiceEmail(_state: InvoiceActionState, formData: FormData): Promise<InvoiceActionState> {
  await verifyAdminAction("invoices", "email");

  const invoiceId = String(formData.get("invoiceId") ?? "");
  if (!invoiceId) return { error: "Missing invoice." };

  const invoice = await getInvoiceByIdAdmin(invoiceId);
  if (!invoice) return { error: "Invoice not found." };
  if (!invoice.customer?.email) return { error: "This customer has no email on file." };

  const buffer = await renderInvoicePdfBuffer(invoice);
  const serviceTitle =
    invoice.items.length > 1
      ? `${invoice.items.length} services`
      : (invoice.items[0]?.title ?? invoice.service?.title ?? "your service");

  const invoiceEmail = await invoiceCreatedEmail({
    name: invoice.customer.name,
    invoiceNumber: `INV-${invoice.invoice_no}`,
    amountLabel: `$${invoice.amount.toFixed(2)}`,
    serviceTitle,
    invoicesUrl: `${await getAppUrl()}/account/invoices?focus=${invoice.id}`
  });

  const { sent } = await sendEmail({
    to: invoice.customer.email,
    ...invoiceEmail,
    attachments: [{ filename: `INV-${invoice.invoice_no}.pdf`, content: buffer }]
  });
  if (!sent) return { error: "Could not send the email. Please try again." };

  return { success: true };
}
