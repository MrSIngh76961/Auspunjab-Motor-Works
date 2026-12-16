"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminSection, verifyAdminAction } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/auth/password";
import { EMAIL_RE } from "@/lib/validation";
import { getCustomerDetailAdmin, type CustomerDetail } from "@/lib/customers/dal";
import { sendAccountActivationLink } from "@/lib/activation/dal";

export type CustomerActionState = { error?: string; success?: boolean } | undefined;

export async function createCustomer(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  await verifyAdminAction("customers", "create");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { error: "Enter the customer's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const passwordHash = await hashPassword(password);
  const { error } = await supabase.from("users").insert({
    name,
    email,
    phone: phone || null,
    password_hash: passwordHash,
    role: "customer",
    email_verified: true
  });
  if (error) return { error: "Could not create the customer. Please try again." };

  revalidatePath("/admin/customers");
  return { success: true };
}

export async function updateCustomerDetails(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  await verifyAdminAction("customers", "update");

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!id) return { error: "Missing customer." };
  if (name.length < 2) return { error: "Enter the customer's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password && password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("users").select("id").eq("email", email).neq("id", id).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const update: { name: string; email: string; phone: string | null; password_hash?: string } = { name, email, phone: phone || null };
  if (password) update.password_hash = await hashPassword(password);

  const { error } = await supabase.from("users").update(update).eq("id", id).eq("role", "customer");
  if (error) return { error: "Could not update this customer. Please try again." };

  revalidatePath("/admin/customers");
  return { success: true };
}

export async function getCustomerDetail(id: string): Promise<CustomerDetail | null> {
  await verifyAdminSection("customers");
  return getCustomerDetailAdmin(id);
}

export async function resendActivationEmail(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  await verifyAdminAction("customers", "update");

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing customer." };

  const supabase = createServiceClient();
  const { data: customer } = await supabase
    .from("users")
    .select("id, name, email, password_hash")
    .eq("id", id)
    .eq("role", "customer")
    .maybeSingle();

  if (!customer) return { error: "Customer not found." };
  if (!customer.email) return { error: "This customer has no email on file." };
  if (customer.password_hash) return { error: "This customer has already activated their account." };

  const { sent } = await sendAccountActivationLink(customer.id, customer.name, customer.email);
  if (!sent) return { error: "Could not send the email. Check that the \"Account Created\" notification is enabled in Settings, or try again." };

  return { success: true };
}

export async function toggleCustomerActive(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  await verifyAdminAction("customers", "update");

  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";

  if (!id) return { error: "Missing customer." };

  const { error } = await createServiceClient().from("users").update({ is_active: isActive }).eq("id", id).eq("role", "customer");
  if (error) return { error: "Could not update this customer. Please try again." };

  revalidatePath("/admin/customers");
  return { success: true };
}
