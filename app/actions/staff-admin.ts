"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/auth/password";
import { EMAIL_RE } from "@/lib/validation";
import { DEFAULT_STAFF_PERMISSIONS, PERMISSION_RESOURCES, MODULE_ACTIONS, type StaffPermissions, type ModulePermission } from "@/lib/auth/admin-permissions";

export type StaffActionState = { error?: string; success?: boolean } | undefined;

// Only super_admin manages staff accounts -- a staff member can never create or re-permission
// another staff member.
async function requireStaffManager() {
  const session = await verifyAdmin();
  if (session.adminRole !== "super_admin") redirect("/admin");
  return session;
}

export async function createStaffAccount(_state: StaffActionState, formData: FormData): Promise<StaffActionState> {
  await requireStaffManager();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { error: "Enter the staff member's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const passwordHash = await hashPassword(password);
  const { error } = await supabase.from("users").insert({
    name,
    email,
    password_hash: passwordHash,
    role: "admin",
    admin_role: "service_staff",
    permissions: DEFAULT_STAFF_PERMISSIONS,
    email_verified: true
  });
  if (error) return { error: "Could not create the staff account. Please try again." };

  revalidatePath("/admin/staff");
  return { success: true };
}

export async function updateStaffDetails(_state: StaffActionState, formData: FormData): Promise<StaffActionState> {
  await requireStaffManager();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!id) return { error: "Missing staff account." };
  if (name.length < 2) return { error: "Enter the staff member's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password && password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase.from("users").select("id").eq("email", email).neq("id", id).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const update: { name: string; email: string; password_hash?: string } = { name, email };
  if (password) update.password_hash = await hashPassword(password);

  const { error } = await supabase.from("users").update(update).eq("id", id).eq("role", "admin").eq("admin_role", "service_staff");
  if (error) return { error: "Could not update this account. Please try again." };

  revalidatePath("/admin/staff");
  return { success: true };
}

export async function updateStaffPermissions(_state: StaffActionState, formData: FormData): Promise<StaffActionState> {
  await requireStaffManager();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing staff account." };

  const permissions: StaffPermissions = {};
  for (const { key } of PERMISSION_RESOURCES) {
    const view = formData.get(`perm_${key}_view`) === "true";
    const actions = MODULE_ACTIONS[key] ?? [];
    if (actions.length === 0) {
      permissions[key] = view;
      continue;
    }
    const mod: ModulePermission = { view };
    for (const action of actions) mod[action] = formData.get(`perm_${key}_${action}`) === "true";
    permissions[key] = mod;
  }

  const { error } = await createServiceClient()
    .from("users")
    .update({ permissions })
    .eq("id", id)
    .eq("role", "admin")
    .eq("admin_role", "service_staff");
  if (error) return { error: "Could not update permissions. Please try again." };

  revalidatePath("/admin/staff");
  return { success: true };
}

export async function toggleStaffActive(_state: StaffActionState, formData: FormData): Promise<StaffActionState> {
  await requireStaffManager();

  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";
  if (!id) return { error: "Missing staff account." };

  const { error } = await createServiceClient()
    .from("users")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("role", "admin")
    .eq("admin_role", "service_staff");
  if (error) return { error: "Could not update this account. Please try again." };

  revalidatePath("/admin/staff");
  return { success: true };
}
