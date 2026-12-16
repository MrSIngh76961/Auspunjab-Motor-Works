import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionPayload, deleteSession } from "@/lib/auth/session";
import { createServiceClient } from "@/lib/supabase/server";
import {
  hasSectionAccess,
  hasActionAccess,
  type AdminResource,
  type PermissionResource,
  type PermissionAction,
  type StaffPermissions
} from "@/lib/auth/admin-permissions";

export const verifySession = cache(async () => {
  const session = await getSessionPayload();
  if (!session?.userId) redirect("/auth");
  if (session.role === "admin") redirect("/admin");
  return session;
});

export const verifyAdmin = cache(async () => {
  const session = await getSessionPayload();
  if (!session?.userId) redirect("/admin/login");
  if (session.role !== "admin") redirect("/account");
  return session;
});

/**
 * Resource-level authorization. super_admin always passes; service_staff is gated by their
 * `permissions` row via hasSectionAccess(). Returns a boolean -- never redirects -- so callers
 * that want to render an in-page "Access denied" state (e.g. a direct URL hit on a page) can
 * branch on it themselves, the way app/admin/[section]/page.tsx does.
 */
export async function canAccessAdminSection(resource: AdminResource) {
  const session = await getSessionPayload();
  if (!session?.userId || session.role !== "admin") return false;

  let permissions: StaffPermissions | null = null;
  if (session.adminRole === "service_staff") {
    const user = await getCurrentUser();
    permissions = (user?.permissions as StaffPermissions | null) ?? null;
  }
  return hasSectionAccess(session.adminRole, permissions, resource);
}

/**
 * Admin check for a given section that enforces the result by redirecting on denial, rather
 * than returning a boolean -- this is the one every Server Action and direct route (PDF
 * downloads, etc.) should call, since those have no graceful in-page "Access denied" state to
 * fall back to: a staff account without this section's permission is sent back to /admin
 * instead of the mutation/download going through. Page components that render their own
 * "Access denied" UI should use verifyAdmin() + canAccessAdminSection() directly instead (see
 * app/admin/[section]/page.tsx), since calling this here would redirect before that UI ever
 * gets a chance to render.
 */
export async function verifyAdminSection(resource: AdminResource) {
  const session = await verifyAdmin();
  if (!(await canAccessAdminSection(resource))) redirect("/admin");
  return session;
}

/**
 * Action-level counterpart to canAccessAdminSection -- Phase 2. A module being viewable
 * (canAccessAdminSection) doesn't imply a given create/update/delete/download/email on it is
 * allowed; this is the boolean check for that, for any caller that wants to branch on it
 * in-page instead of redirecting.
 */
export async function canPerformAdminAction(resource: PermissionResource, action: PermissionAction) {
  const session = await getSessionPayload();
  if (!session?.userId || session.role !== "admin") return false;

  let permissions: StaffPermissions | null = null;
  if (session.adminRole === "service_staff") {
    const user = await getCurrentUser();
    permissions = (user?.permissions as StaffPermissions | null) ?? null;
  }
  return hasActionAccess(session.adminRole, permissions, resource, action);
}

/**
 * The enforcing counterpart Server Actions should call for a create/update/delete/download/
 * email mutation, in place of verifyAdminSection -- redirects to /admin on denial, same as
 * verifyAdminSection does for the plain view gate.
 */
export async function verifyAdminAction(resource: PermissionResource, action: PermissionAction) {
  const session = await verifyAdmin();
  if (!(await canPerformAdminAction(resource, action))) redirect("/admin");
  return session;
}

// Plain read, safe to call from any context (Server Component render or Server Action) --
// unlike verifySession()/verifyAdmin(), this never touches cookies, so it's the one to use
// wherever a layout just needs to know "is this account currently disabled" without redirecting.
export const isAccountActive = cache(async (userId: string) => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("users").select("is_active").eq("id", userId).maybeSingle();
  return data?.is_active !== false;
});

// Only call this from inside a real Server Action (never a plain page/layout render) --
// deleteSession() mutates cookies, which Next only permits in a Server Action or Route
// Handler. A disabled customer's existing session is otherwise blocked from seeing any
// real content via the /account layout's render-time check (see app/account/layout.tsx),
// which doesn't need to touch cookies at all. This is the belt-and-braces check for
// mutating actions (booking, rescheduling, etc.) in case a stale tab tries to submit one.
export async function assertAccountActive(userId: string) {
  if (await isAccountActive(userId)) return;
  await deleteSession();
  redirect("/auth?disabled=1");
}

export const CUSTOMER_AVATAR_BUCKET = "customer-avatars";

export const getCurrentUser = cache(async () => {
  const session = await getSessionPayload();
  if (!session?.userId) return null;

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("users")
    .select("id, name, email, phone, address, preferred_contact, role, admin_role, created_at, is_active, avatar_path, permissions")
    .eq("id", session.userId)
    .single();

  if (!data) return null;

  return {
    ...data,
    avatarUrl: data.avatar_path ? supabase.storage.from(CUSTOMER_AVATAR_BUCKET).getPublicUrl(data.avatar_path).data.publicUrl : null
  };
});

// Plain read keyed by userId (no session), for gating outbound email from Server Actions
// that already have a target user in hand (booking flows, admin actions, etc.).
export const isUserSubscribedToEmail = cache(async (userId: string) => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("user_settings").select("email_notifications").eq("user_id", userId).maybeSingle();
  return data?.email_notifications !== false;
});

export const getMySettings = cache(async () => {
  const session = await verifySession();
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("user_settings")
    .select("email_notifications, sms_notifications, appointment_reminders, marketing_offers")
    .eq("user_id", session.userId)
    .single();

  return (
    data ?? {
      email_notifications: true,
      sms_notifications: true,
      appointment_reminders: true,
      marketing_offers: true
    }
  );
});
