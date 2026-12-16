import type { AdminRole } from "@/lib/auth/session";

export type AdminResource =
  | "dashboard"
  | "appointments"
  | "quick-bookings"
  | "calendar"
  | "customers"
  | "vehicles"
  | "services"
  | "invoices"
  | "transactions"
  | "reviews"
  | "offers"
  | "messages"
  | "newsletter"
  | "notifications"
  | "settings"
  | "help"
  | "staff";

// Sections a service_staff account can be individually switched on/off for. "dashboard" and
// "help" are always visible to any admin (dashboard hides its revenue figures for staff
// instead -- see AdminDashboard); "staff" (managing staff accounts) is never grantable to
// staff themselves, only to super_admin.
export type PermissionResource = Exclude<AdminResource, "dashboard" | "help" | "staff">;

// Action-level granularity, Phase 2. A module's checkbox in Phase 1 only ever meant "view"; it
// still does, but now each module can additionally carry its own create/update/delete/
// download/email flags, checked only by the Server Actions that actually perform that kind of
// mutation (see MODULE_ACTIONS below for which actions apply to which module). "view" with no
// per-action overrides behaves exactly like Phase 1 (full access to whatever the module offers).
export type PermissionAction = "create" | "update" | "delete" | "download" | "email";

export type ModulePermission = { view: boolean } & Partial<Record<PermissionAction, boolean>>;

// A module's value is either the Phase 1 flat boolean (legacy data, and still what a fresh
// DEFAULT_STAFF_PERMISSIONS entry looks like) or the Phase 2 object form -- normalizeModulePermission
// below is the only place that needs to understand both shapes.
export type StaffPermissions = Partial<Record<PermissionResource, boolean | ModulePermission>>;

export const PERMISSION_RESOURCES: { key: PermissionResource; label: string }[] = [
  { key: "appointments", label: "Appointments" },
  { key: "quick-bookings", label: "Quick Bookings" },
  { key: "calendar", label: "Calendar & Slots" },
  { key: "customers", label: "Customers" },
  { key: "vehicles", label: "Vehicles" },
  { key: "services", label: "Services" },
  { key: "invoices", label: "Invoices" },
  { key: "transactions", label: "Transactions" },
  { key: "reviews", label: "Reviews" },
  { key: "offers", label: "Offers" },
  { key: "messages", label: "Messages" },
  { key: "newsletter", label: "Newsletter" },
  { key: "notifications", label: "Notifications" },
  { key: "settings", label: "Settings" }
];

// Which action-level checkboxes a module's Permissions row exposes, beyond the base "view"
// checkbox -- derived from what that module's Server Actions actually do. A module left out of
// an array here (e.g. vehicles has no dedicated mutation actions yet) only ever gets the plain
// view toggle. "download"/"email" are their own actions (not folded into "view") because
// exporting or sending an invoice out of the workshop is more sensitive than just looking at it
// on screen -- printing isn't separately gated since it only acts on data already on the page.
export const MODULE_ACTIONS: Partial<Record<PermissionResource, PermissionAction[]>> = {
  appointments: ["update"],
  "quick-bookings": ["update"],
  calendar: ["create", "delete"],
  customers: ["create", "update"],
  // No delete entry: deleteService exists server-side but nothing in the UI calls it yet
  // (services only get created, edited, or Active/Inactive toggled) -- a checkbox for it would
  // gate a feature that doesn't exist on screen.
  services: ["create", "update"],
  invoices: ["create", "update", "delete", "download", "email"],
  transactions: ["download"],
  reviews: ["update"],
  offers: ["create", "update"],
  messages: ["update"],
  newsletter: ["delete"],
  notifications: ["create"],
  settings: ["create", "update"]
};

export const ACTION_LABELS: Record<PermissionAction, string> = {
  create: "Create",
  update: "Edit",
  delete: "Delete",
  download: "Download",
  email: "Email"
};

// Per-module overrides for when the generic action name reads as confusing in that module's
// context -- e.g. calendar has no literal "delete": blockSlot/unblockSlot are its create/delete
// actions, so the checkbox should say what actually happens (Block/Unblock), not "Create"/"Delete".
const ACTION_LABEL_OVERRIDES: Partial<Record<PermissionResource, Partial<Record<PermissionAction, string>>>> = {
  calendar: { create: "Block slot", delete: "Unblock slot" },
  // None of these modules have a literal content-edit action -- their "update" is really a
  // status change or moderation step, so the checkbox says that instead of the generic "Edit".
  // (customers.update genuinely is an edit now -- name/email/password -- plus activate/deactivate,
  // so it keeps the default "Edit" label instead of an override.)
  reviews: { update: "Moderate" },
  messages: { update: "Mark status" },
  "quick-bookings": { update: "Update status" },
  appointments: { update: "Manage status" }
};

export function actionLabel(resource: PermissionResource, action: PermissionAction): string {
  return ACTION_LABEL_OVERRIDES[resource]?.[action] ?? ACTION_LABELS[action];
}

// Normalizes either shape into a full object so callers never have to special-case the legacy
// boolean. A plain `true` means "whatever this module offers, allow all of it" (Phase 1
// behaviour, and what a fresh module checkbox still means until someone narrows it); `false`/
// missing means no access at all, to the module or any of its actions.
export function normalizeModulePermission(value: boolean | ModulePermission | undefined | null): ModulePermission {
  if (value === true) return { view: true, create: true, update: true, delete: true, download: true, email: true };
  if (!value) return { view: false };
  return {
    view: value.view === true,
    create: value.create ?? value.view,
    update: value.update ?? value.view,
    delete: value.delete ?? value.view,
    download: value.download ?? value.view,
    email: value.email ?? value.view
  };
}

// Applied when a new staff account is created. On: the core day-to-day ops a workshop needs
// to keep running without the owner present. Off: money-aggregate views (Transactions,
// Settings) and marketing/PR-flavoured sections (Reviews, Offers, Newsletter, Messages) --
// those are the owner's call to make per staff member, not a day-one default.
export const DEFAULT_STAFF_PERMISSIONS: StaffPermissions = {
  appointments: true,
  "quick-bookings": true,
  calendar: true,
  customers: true,
  vehicles: true,
  services: true,
  invoices: true,
  transactions: false,
  reviews: false,
  offers: false,
  messages: false,
  newsletter: false,
  notifications: true,
  settings: false
};

// Only two tiers are actually used: super_admin (full access) and service_staff
// (permission-gated per below). workshop_manager exists in the DB enum but isn't assigned to
// anyone and is treated the same as an unrecognized role -- no access.

/** Pure, no DB access -- safe to call from both server and client code. */
export function hasSectionAccess(
  adminRole: AdminRole | undefined,
  permissions: StaffPermissions | null | undefined,
  resource: AdminResource
): boolean {
  if (adminRole === "super_admin") return true;
  if (adminRole !== "service_staff") return false;
  if (resource === "dashboard" || resource === "help") return true;
  if (resource === "staff") return false;
  return normalizeModulePermission(permissions?.[resource as PermissionResource]).view;
}

/**
 * Action-level authorization on top of hasSectionAccess -- a module being viewable doesn't
 * automatically mean a given mutation on it is allowed; this is what Server Actions that
 * create/update/delete/download/email should check instead of the plain view gate.
 */
export function hasActionAccess(
  adminRole: AdminRole | undefined,
  permissions: StaffPermissions | null | undefined,
  resource: PermissionResource,
  action: PermissionAction
): boolean {
  if (adminRole === "super_admin") return true;
  if (adminRole !== "service_staff") return false;
  return normalizeModulePermission(permissions?.[resource])[action] === true;
}
