import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { NotificationRecord } from "@/lib/notifications/dal";
import { notificationChannelName } from "@/lib/notifications/channel";
import { isAdminNotificationEnabled, type AdminNotificationKey } from "@/lib/settings/dal";
import { sendEmail } from "@/lib/email/send";
import { adminNotificationEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";
import { hasSectionAccess, type PermissionResource, type StaffPermissions } from "@/lib/auth/admin-permissions";
import type { AdminRole } from "@/lib/auth/session";

/**
 * Insert a notification row and push it live to the recipient over a Supabase Realtime
 * broadcast channel. Broadcast (not Postgres Changes) because this app's auth is a custom
 * JWT cookie, not Supabase Auth -- there's no auth.uid() for RLS-gated table-change realtime
 * to key off, so the server explicitly publishes to a channel named after the recipient.
 */
export async function createNotification(params: {
  userId: string;
  category: string;
  title: string;
  message: string;
  relatedAppointmentId?: string;
}): Promise<NotificationRecord | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: params.userId,
      category: params.category,
      title: params.title,
      message: params.message,
      related_appointment_id: params.relatedAppointmentId ?? null
    })
    .select("id, category, title, message, is_read, created_at")
    .single();

  if (error || !data) return null;

  const channel = supabase.channel(notificationChannelName(params.userId));
  await channel.httpSend("new", data);
  await supabase.removeChannel(channel);

  return data;
}

/**
 * Notify every admin in-app (always on) and, when `notificationKey` is given and enabled in
 * admin_notification_settings, email every admin too. When `resource` is given, only admins who
 * can actually access that section get notified at all -- a staff member with no Invoices
 * access shouldn't be told (in-app or by email) about a payment, for example. super_admin always
 * passes this check regardless of resource.
 */
export async function notifyAllAdmins(params: {
  category: string;
  title: string;
  message: string;
  relatedAppointmentId?: string;
  notificationKey?: AdminNotificationKey;
  actionPath?: string;
  resource?: PermissionResource;
}): Promise<void> {
  const { notificationKey, actionPath, resource, ...notifyParams } = params;
  const supabase = createServiceClient();
  const { data: allAdmins } = await supabase.from("users").select("id, email, admin_role, permissions").eq("role", "admin");

  const admins = resource
    ? (allAdmins ?? []).filter((a) =>
        hasSectionAccess(a.admin_role as AdminRole, a.permissions as StaffPermissions | null, resource)
      )
    : (allAdmins ?? []);

  await Promise.all(admins.map((admin) => createNotification({ userId: admin.id, ...notifyParams })));

  if (!admins.length || !notificationKey || !(await isAdminNotificationEnabled(notificationKey))) return;

  const appUrl = await getAppUrl();
  const email = await adminNotificationEmail({
    title: params.title,
    message: params.message,
    actionLabel: actionPath ? "Open admin dashboard" : undefined,
    actionUrl: actionPath ? `${appUrl}${actionPath}` : undefined
  });
  await Promise.all(admins.map((admin) => sendEmail({ to: admin.email, ...email })));
}

export async function notifyAllCustomers(params: { category: string; title: string; message: string }): Promise<number> {
  const supabase = createServiceClient();
  const { data: customers } = await supabase.from("users").select("id").eq("role", "customer");
  await Promise.all((customers ?? []).map((customer) => createNotification({ userId: customer.id, ...params })));
  return customers?.length ?? 0;
}
