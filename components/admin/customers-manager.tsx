"use client";

import { startTransition, useEffect, useState } from "react";
import { Ban, Calendar, Car, CheckCircle2, Mail, Phone, Plus, User, UserPlus, Users } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  createCustomer,
  getCustomerDetail,
  toggleCustomerActive,
  resendActivationEmail,
  updateCustomerDetails
} from "@/app/actions/customers-admin";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { CustomerDetail, CustomerRecord } from "@/lib/customers/dal";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]";

const TABS = ["All", "Active", "Disabled"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function matchesTab(tab: Tab, isActive: boolean) {
  if (tab === "All") return true;
  return tab === "Active" ? isActive : !isActive;
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Avatar({ name, avatarUrl, size, onClick }: { name: string; avatarUrl: string | null; size: "sm" | "lg"; onClick?: () => void }) {
  const dims = size === "sm" ? "h-9 w-9 text-xs" : "h-16 w-16 text-lg";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!avatarUrl}
      className={`flex ${dims} shrink-0 items-center justify-center overflow-hidden rounded-full border border-[rgba(255,112,0,0.35)] bg-[#e4eee9] font-bold text-[#18352b] ${avatarUrl ? "cursor-zoom-in" : "cursor-default"}`}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- clickable thumbnail, opened bigger in a lightbox on click
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        initialsOf(name)
      )}
    </button>
  );
}

function AvatarLightbox({ url, name, onClose }: { url: string; name: string; onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close"
      className="fixed inset-0 z-[200] flex cursor-zoom-out items-center justify-center bg-black/75 p-8"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- full-size view of an already-hosted image, next/image adds no benefit for a one-off lightbox */}
      <img src={url} alt={name} className="max-h-[80vh] max-w-[80vw] rounded-2xl object-contain shadow-2xl" />
    </button>
  );
}

export function CustomersManager({
  title,
  description,
  navTitle,
  customers
}: {
  title: string;
  description: string;
  navTitle: string;
  customers: CustomerRecord[];
}) {
  const currentUser = useCurrentUser();
  const canCreate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "customers", "create");
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "customers", "update");

  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const now = new Date();
  const newThisMonth = customers.filter((c) => {
    const created = new Date(c.created_at);
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
  }).length;

  const kpis = [
    { icon: Users, label: "Total customers", value: customers.length },
    { icon: UserPlus, label: "New this month", value: newThisMonth },
    { icon: CheckCircle2, label: "Active accounts", value: customers.filter((c) => c.is_active).length },
    { icon: Ban, label: "Disabled accounts", value: customers.filter((c) => !c.is_active).length }
  ];

  const counts = Object.fromEntries(TABS.map((t) => [t, customers.filter((c) => matchesTab(t, c.is_active)).length])) as Record<
    Tab,
    number
  >;
  const filtered = customers.filter(
    (c) =>
      matchesTab(tab, c.is_active) &&
      (search.trim() === "" ||
        [c.name, c.email ?? "", c.phone ?? ""].some((f) => f.toLowerCase().includes(search.trim().toLowerCase())))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <>
      <SectionTitle
        eyebrow={navTitle}
        title={title}
        action={
          canCreate ? (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#17342b]"
            >
              <Plus size={17} /> Add customer
            </button>
          ) : undefined
        }
      />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ icon: Icon, label, value }) => (
          <AdminCard key={label} className="p-5">
            <Icon className="text-[#ff7000]" size={21} />
            <p className="mt-4 text-sm font-semibold text-[#64766b]">{label}</p>
            <p className="mt-2 text-3xl font-black">{value}</p>
          </AdminCard>
        ))}
      </div>

      <div className="mb-4">
        <input
          placeholder="Search by name, email, or phone"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === t ? "bg-[#193b2e] text-[var(--gold)]" : "bg-white text-[#62766b] hover:bg-[rgba(255,112,0,0.1)]"}`}
          >
            {t}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-black ${tab === t ? "bg-[var(--gold)]/20 text-[var(--gold)]" : "bg-[#e2ebe3] text-[#62766b]"}`}
            >
              {counts[t]}
            </span>
          </button>
        ))}
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-[#f7faf6] text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Customer</th>
                <th className="px-4 py-4">Phone / email</th>
                <th className="px-4 py-4">Vehicles</th>
                <th className="px-4 py-4">Appointments</th>
                <th className="px-4 py-4">Last service</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No customers in this view.
                  </td>
                </tr>
              ) : (
                paged.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={c.name}
                          avatarUrl={c.avatarUrl}
                          size="sm"
                          onClick={() => c.avatarUrl && setLightbox({ url: c.avatarUrl, name: c.name })}
                        />
                        {c.name}
                      </div>
                    </td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">
                      {c.phone ?? "—"}
                      {c.email && <small className="mt-1 block">{c.email}</small>}
                    </td>
                    <td className="px-4 py-5">{c.vehicleCount}</td>
                    <td className="px-4 py-5">{c.appointmentCount}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{c.lastServiceDate ? formatDate(c.lastServiceDate) : "—"}</td>
                    <td className="px-4 py-5">
                      <Status value={c.is_active ? "Active" : "Disabled"} />
                    </td>
                    <td className="px-6 py-5">
                      <button onClick={() => setSelectedId(c.id)} className="text-xs font-bold text-[#ff7000]">
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>

      {selectedId && <CustomerDetailModal customerId={selectedId} onClose={() => setSelectedId(null)} canUpdate={canUpdate} />}
      {lightbox && <AvatarLightbox url={lightbox.url} name={lightbox.name} onClose={() => setLightbox(null)} />}
      {creating && <CreateCustomerModal onClose={() => setCreating(false)} />}
    </>
  );
}

function CreateCustomerModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
    fd.set("phone", phone);
    fd.set("password", password);
    startTransition(async () => {
      const result = await createCustomer(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  const canSubmit = name.trim().length >= 2 && email.trim() && password.length >= 8 && !pending;

  return (
    <Modal open onClose={onClose} title="Add customer">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Customer account created.
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-bold">
            Name <span className="text-red-600">*</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. John Smith" className={inputClass} />
          </label>
          <label className="block text-sm font-bold">
            Email <span className="text-red-600">*</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@email.com"
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-bold">
            Phone <span className="font-normal text-[#89968e]">(optional)</span>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^\d+\-() ]/g, ""))}
              placeholder="e.g. 0412 345 678"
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

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <button type="submit" disabled={!canSubmit} className={`${buttonClass} w-full`}>
            {pending ? "Creating..." : "Create customer"}
          </button>
        </form>
      )}
    </Modal>
  );
}

function CustomerDetailModal({
  customerId,
  onClose,
  canUpdate
}: {
  customerId: string;
  onClose: () => void;
  canUpdate: boolean;
}) {
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDisable, setConfirmingDisable] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    getCustomerDetail(customerId).then(setDetail);
  }, [customerId]);

  function toggle(nextActive: boolean) {
    if (!detail) return;
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", detail.id);
    fd.set("isActive", String(nextActive));
    startTransition(async () => {
      const result = await toggleCustomerActive(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDetail((prev) => (prev ? { ...prev, is_active: nextActive } : prev));
    });
  }

  function resendActivation() {
    if (!detail) return;
    setResending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", detail.id);
    startTransition(async () => {
      const result = await resendActivationEmail(undefined, fd);
      setResending(false);
      if (result?.error) setError(result.error);
      else setResent(true);
    });
  }

  return (
    <Modal open onClose={onClose} title="Customer details">
      {!detail ? (
        <p className="py-8 text-center text-sm text-[#65756c]">Loading...</p>
      ) : (
        <div className="space-y-5">
          <ConfirmDialog
            open={confirmingDisable}
            title="Disable this customer's account?"
            message="They will no longer be able to log in. Any active session will be signed out immediately."
            confirmLabel="Disable account"
            danger
            onConfirm={() => {
              setConfirmingDisable(false);
              toggle(false);
            }}
            onCancel={() => setConfirmingDisable(false)}
          />
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <div className="mb-3 flex items-center gap-3">
              <Avatar name={detail.name} avatarUrl={detail.avatarUrl} size="lg" onClick={() => detail.avatarUrl && setLightboxOpen(true)} />
              <p className="flex items-center gap-2 font-bold text-[#193229]">
                <User size={15} /> {detail.name}
              </p>
            </div>
            {detail.phone && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Phone size={13} /> {detail.phone}
              </p>
            )}
            {detail.email && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Mail size={13} /> {detail.email}
              </p>
            )}
            <p className="mt-2 text-xs text-[#89968e]">Customer since {formatDate(detail.created_at.slice(0, 10))}</p>
            <div className="mt-3 flex items-center gap-3">
              <Status value={detail.is_active ? "Active" : "Disabled"} />
              {canUpdate && (
                <button onClick={() => setEditing(true)} className="text-xs font-bold text-[#ff7000] hover:underline">
                  Edit
                </button>
              )}
              {canUpdate &&
                (detail.is_active ? (
                  <button
                    onClick={() => setConfirmingDisable(true)}
                    disabled={pending}
                    className="text-xs font-bold text-[#b24f43] hover:underline disabled:opacity-60"
                  >
                    Disable account
                  </button>
                ) : (
                  <button
                    onClick={() => toggle(true)}
                    disabled={pending}
                    className="text-xs font-bold text-[#2f8a55] hover:underline disabled:opacity-60"
                  >
                    {pending ? "Enabling..." : "Enable account"}
                  </button>
                ))}
            </div>
            {canUpdate && !detail.activated && detail.email && (
              <div className="mt-2 flex items-center gap-2">
                <Status value="Not activated" />
                <button
                  onClick={resendActivation}
                  disabled={resending || resent}
                  className="text-xs font-bold text-[#ff7000] hover:underline disabled:opacity-60"
                >
                  {resent ? "Activation email sent" : resending ? "Sending..." : "Resend activation email"}
                </button>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">
              <Car size={13} /> Vehicles ({detail.vehicles.length})
            </p>
            {detail.vehicles.length === 0 ? (
              <p className="text-sm text-[#89968e]">No vehicles on file.</p>
            ) : (
              <div className="space-y-2">
                {detail.vehicles.map((v) => (
                  <div key={v.id} className="rounded-xl border border-[#e4ebe5] bg-white p-3 text-sm">
                    <span className="font-bold text-[#193229]">
                      {v.make} {v.model}
                    </span>{" "}
                    <span className="text-[#65756c]">&middot; {v.registration_number}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-black tracking-[0.14em] text-[#ff7000] uppercase">
              <Calendar size={13} /> Appointment history ({detail.appointments.length})
            </p>
            {detail.appointments.length === 0 ? (
              <p className="text-sm text-[#89968e]">No appointments yet.</p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {detail.appointments.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#e4ebe5] bg-white p-3 text-xs text-[#65756c]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#193229]">{a.service ?? "Service"}</span>
                      <Status value={a.status} />
                    </div>
                    <p className="mt-1">
                      {formatDate(a.appointment_date)} &middot; {a.slot_label}
                      {a.vehicle ? ` · ${a.vehicle}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Close
          </button>
        </div>
      )}
      {lightboxOpen && detail?.avatarUrl && (
        <AvatarLightbox url={detail.avatarUrl} name={detail.name} onClose={() => setLightboxOpen(false)} />
      )}
      {editing && detail && (
        <EditCustomerModal
          detail={detail}
          onClose={() => setEditing(false)}
          onSaved={(patch) => {
            setDetail((prev) => (prev ? { ...prev, ...patch } : prev));
            setEditing(false);
          }}
        />
      )}
    </Modal>
  );
}

function EditCustomerModal({
  detail,
  onClose,
  onSaved
}: {
  detail: CustomerDetail;
  onClose: () => void;
  onSaved: (patch: { name: string; email: string | null; phone: string | null }) => void;
}) {
  const [name, setName] = useState(detail.name);
  const [email, setEmail] = useState(detail.email ?? "");
  const [phone, setPhone] = useState(detail.phone ?? "");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", detail.id);
    fd.set("name", name);
    fd.set("email", email);
    fd.set("phone", phone);
    fd.set("password", password);
    startTransition(async () => {
      const result = await updateCustomerDetails(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else onSaved({ name, email, phone: phone || null });
    });
  }

  const canSubmit = name.trim().length >= 2 && email.trim() && (password.length === 0 || password.length >= 8) && !pending;

  return (
    <Modal open onClose={onClose} title={`Edit — ${detail.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-bold">
          Name <span className="text-red-600">*</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. John Smith" className={inputClass} />
        </label>
        <label className="block text-sm font-bold">
          Email <span className="text-red-600">*</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@email.com"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-bold">
          Phone <span className="font-normal text-[#89968e]">(optional)</span>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\-() ]/g, ""))}
            placeholder="e.g. 0412 345 678"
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
    </Modal>
  );
}
