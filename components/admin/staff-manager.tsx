"use client";

import { startTransition, useState } from "react";
import { Plus, Info } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Modal } from "@/components/ui/modal";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import {
  createStaffAccount,
  toggleStaffActive,
  updateStaffDetails,
  updateStaffPermissions,
  type StaffActionState
} from "@/app/actions/staff-admin";
import {
  DEFAULT_STAFF_PERMISSIONS,
  PERMISSION_RESOURCES,
  MODULE_ACTIONS,
  actionLabel,
  normalizeModulePermission,
  type StaffPermissions,
  type PermissionResource,
  type PermissionAction,
  type ModulePermission
} from "@/lib/auth/admin-permissions";
import type { StaffAccountRecord } from "@/lib/staff/dal";

const inputClass = "mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]";
const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";

function DefaultAccessInfo() {
  const [open, setOpen] = useState(false);
  const granted = PERMISSION_RESOURCES.filter(({ key }) => normalizeModulePermission(DEFAULT_STAFF_PERMISSIONS[key]).view);
  const denied = PERMISSION_RESOURCES.filter(({ key }) => !normalizeModulePermission(DEFAULT_STAFF_PERMISSIONS[key]).view);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#65776c] hover:text-[#ff7000]"
      >
        <Info size={14} /> What access will this account have by default?
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-xl border border-[#d8e3d9] bg-[#f8faf6] p-4 text-xs leading-5 text-[#3c5147]">
          <p>
            <span className="font-black text-[#2f8a55]">Can access:</span> {granted.map((g) => g.label).join(", ")}
          </p>
          <p>
            <span className="font-black text-[#b24f43]">Cannot access</span>{" "}
            <span className="font-normal text-[#65776c]">(switch on anytime from &ldquo;Permissions&rdquo;):</span>{" "}
            {denied.map((g) => g.label).join(", ")}
          </p>
          <p className="text-[#65776c]">
            Dashboard is always visible to any staff account, but revenue figures are hidden. Managing staff accounts is always
            super-admin only.
          </p>
        </div>
      )}
    </div>
  );
}

function enabledCount(permissions: StaffPermissions | null) {
  const effective = permissions ?? DEFAULT_STAFF_PERMISSIONS;
  return PERMISSION_RESOURCES.filter(({ key }) => normalizeModulePermission(effective[key]).view).length;
}

export function StaffManager({
  title,
  description,
  navTitle,
  staffAccounts
}: {
  title: string;
  description: string;
  navTitle: string;
  staffAccounts: StaffAccountRecord[];
}) {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffAccountRecord | null>(null);
  const [permissionsFor, setPermissionsFor] = useState<StaffAccountRecord | null>(null);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(staffAccounts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = staffAccounts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <SectionTitle
        eyebrow={navTitle}
        title={title}
        action={
          <button
            onClick={() => setCreating(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#17342b]"
          >
            <Plus size={17} /> Add staff
          </button>
        }
      />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left">
            <thead className="bg-[#f7faf6] text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Staff member</th>
                <th className="px-4 py-4">Access</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {staffAccounts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No staff accounts yet. Staff can create and check invoices without seeing revenue totals.
                  </td>
                </tr>
              ) : (
                paged.map((s) => (
                  <tr key={s.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">
                      {s.name}
                      <small className="mt-1 block font-normal text-[#65776c]">{s.email}</small>
                    </td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">
                      {enabledCount(s.permissions)} of {PERMISSION_RESOURCES.length} sections
                    </td>
                    <td className="px-4 py-5">
                      <Status value={s.is_active ? "Active" : "Disabled"} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <button onClick={() => setEditing(s)} className="text-xs font-bold text-[#ff7000]">
                          Edit
                        </button>
                        <button onClick={() => setPermissionsFor(s)} className="text-xs font-bold text-[#ff7000]">
                          Permissions
                        </button>
                        <ToggleActiveButton staff={s} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} totalItems={staffAccounts.length} onChange={setPage} />
      </AdminCard>

      {creating && <CreateStaffModal onClose={() => setCreating(false)} />}
      {editing && <EditStaffModal staff={editing} onClose={() => setEditing(null)} />}
      {permissionsFor && <PermissionsModal staff={permissionsFor} onClose={() => setPermissionsFor(null)} />}
    </>
  );
}

function ToggleActiveButton({ staff }: { staff: StaffAccountRecord }) {
  const [pending, setPending] = useState(false);

  function toggle() {
    setPending(true);
    const fd = new FormData();
    fd.set("id", staff.id);
    fd.set("isActive", String(!staff.is_active));
    startTransition(async () => {
      await toggleStaffActive(undefined, fd);
      setPending(false);
    });
  }

  return (
    <button onClick={toggle} disabled={pending} className="text-xs font-bold text-[#65776c] hover:text-[#ff7000] disabled:opacity-60">
      {staff.is_active ? "Deactivate" : "Activate"}
    </button>
  );
}

function CreateStaffModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("name", name);
    fd.set("email", email);
    fd.set("password", password);
    startTransition(async () => {
      const result: StaffActionState = await createStaffAccount(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  const canSubmit = name.trim().length >= 2 && email.trim() && password.length >= 8 && !pending;

  return (
    <Modal open onClose={onClose} title="Add staff">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Staff account created with the default set of permissions. Open &ldquo;Permissions&rdquo; on their row to fine-tune access.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-bold">
            Name <span className="text-red-600">*</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jaspreet Kaur" className={inputClass} />
          </label>
          <label className="block text-sm font-bold">
            Email <span className="text-red-600">*</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@workshop.com"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-bold">
            Password <span className="text-red-600">*</span>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={inputClass}
            />
          </label>

          <DefaultAccessInfo />

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <button type="submit" disabled={!canSubmit} className={`${buttonClass} w-full`}>
            {pending ? "Creating..." : "Create staff account"}
          </button>
        </form>
      )}
    </Modal>
  );
}

function EditStaffModal({ staff, onClose }: { staff: StaffAccountRecord; onClose: () => void }) {
  const [name, setName] = useState(staff.name);
  const [email, setEmail] = useState(staff.email);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", staff.id);
    fd.set("name", name);
    fd.set("email", email);
    fd.set("password", password);
    startTransition(async () => {
      const result: StaffActionState = await updateStaffDetails(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  const canSubmit = name.trim().length >= 2 && email.trim() && (password.length === 0 || password.length >= 8) && !pending;

  return (
    <Modal open onClose={onClose} title={`Edit — ${staff.name}`}>
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">Staff account updated.</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-bold">
            Name <span className="text-red-600">*</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jaspreet Kaur" className={inputClass} />
          </label>
          <label className="block text-sm font-bold">
            Email <span className="text-red-600">*</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@workshop.com"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-bold">
            New password <span className="font-normal text-[#89968e]">(leave blank to keep current)</span>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={inputClass}
            />
          </label>

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <button type="submit" disabled={!canSubmit} className={`${buttonClass} w-full`}>
            {pending ? "Saving..." : "Save changes"}
          </button>
        </form>
      )}
    </Modal>
  );
}

function PermissionsModal({ staff, onClose }: { staff: StaffAccountRecord; onClose: () => void }) {
  const [permissions, setPermissions] = useState<Record<PermissionResource, ModulePermission>>(() => {
    const source = staff.permissions ?? DEFAULT_STAFF_PERMISSIONS;
    const out = {} as Record<PermissionResource, ModulePermission>;
    for (const { key } of PERMISSION_RESOURCES) out[key] = normalizeModulePermission(source[key]);
    return out;
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function toggleView(key: PermissionResource) {
    setPermissions((prev) => {
      const nextView = !prev[key].view;
      if (!nextView) return { ...prev, [key]: { ...prev[key], view: false } };
      // Turning a section on defaults every action under it to on too, same as a fresh staff
      // account -- the admin can then uncheck individual actions instead of starting from zero.
      const allActionsOn = Object.fromEntries((MODULE_ACTIONS[key] ?? []).map((action) => [action, true]));
      return { ...prev, [key]: { ...prev[key], ...allActionsOn, view: true } };
    });
  }

  function toggleAction(key: PermissionResource, action: PermissionAction) {
    setPermissions((prev) => ({ ...prev, [key]: { ...prev[key], [action]: !prev[key][action] } }));
  }

  function resetToDefault() {
    const out = {} as Record<PermissionResource, ModulePermission>;
    for (const { key } of PERMISSION_RESOURCES) out[key] = normalizeModulePermission(DEFAULT_STAFF_PERMISSIONS[key]);
    setPermissions(out);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", staff.id);
    for (const { key } of PERMISSION_RESOURCES) {
      fd.set(`perm_${key}_view`, String(permissions[key].view));
      for (const action of MODULE_ACTIONS[key] ?? []) {
        fd.set(`perm_${key}_${action}`, String(permissions[key][action] === true));
      }
    }
    startTransition(async () => {
      const result: StaffActionState = await updateStaffPermissions(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  return (
    <Modal open onClose={onClose} title={`Permissions — ${staff.name}`} maxWidth="max-w-xl">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">Permissions updated.</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm text-[#65776c]">
              Choose which sections {staff.name} can open, and inside an opened section, which actions they can do. The dashboard never
              shows them revenue totals.
            </p>
            <button
              type="button"
              onClick={resetToDefault}
              className="shrink-0 text-xs font-bold text-[#65776c] hover:text-[#ff7000] hover:underline"
            >
              Reset to default
            </button>
          </div>
          <div className="max-h-[60vh] divide-y divide-[#e5ece5] overflow-y-auto rounded-xl border border-[#e2ebe3]">
            {PERMISSION_RESOURCES.map(({ key, label }) => {
              const mod = permissions[key];
              const actions = MODULE_ACTIONS[key] ?? [];
              return (
                <div key={key} className="px-4 py-3">
                  <label className="flex min-h-11 items-center justify-between gap-4 text-sm font-semibold">
                    {label}
                    <input
                      type="checkbox"
                      checked={mod.view}
                      onChange={() => toggleView(key)}
                      className="h-5 w-5 accent-[#ff7000]"
                    />
                  </label>
                  {mod.view && actions.length > 0 && (
                    <div className="mt-1 mb-1 flex flex-wrap gap-x-5 gap-y-2 pl-1">
                      {actions.map((action) => (
                        <label key={action} className="flex items-center gap-2 text-xs font-bold text-[#5d7165]">
                          <input
                            type="checkbox"
                            checked={mod[action] === true}
                            onChange={() => toggleAction(key, action)}
                            className="h-4 w-4 accent-[#ff7000]"
                          />
                          {actionLabel(key, action)}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
            {pending ? "Saving..." : "Save permissions"}
          </button>
        </form>
      )}
    </Modal>
  );
}
