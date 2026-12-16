"use client";

import { startTransition, useState } from "react";
import { Mail, Phone, Tag } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { updateContactMessageStatus } from "@/app/actions/messages-admin";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { ContactMessageRecord } from "@/lib/contact/dal";

const TABS = ["All", "New", "Read", "Replied"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function matchesTab(tab: Tab, status: string) {
  return tab === "All" || tab === status;
}

export function MessagesManager({
  title,
  description,
  navTitle,
  messages
}: {
  title: string;
  description: string;
  navTitle: string;
  messages: ContactMessageRecord[];
}) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "messages", "update");

  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ContactMessageRecord | null>(null);

  const q = search.trim().toLowerCase();
  const counts = Object.fromEntries(TABS.map((t) => [t, messages.filter((m) => matchesTab(t, m.status)).length])) as Record<Tab, number>;
  const filtered = messages.filter(
    (m) =>
      matchesTab(tab, m.status) &&
      (q === "" ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.phone ?? "").toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-4">
        <input
          placeholder="Search by name, email, phone or subject"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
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
          <table className="w-full min-w-[900px] text-left">
            <thead className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-4 py-4">Subject</th>
                <th className="px-4 py-4">Received</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    No messages in this view.
                  </td>
                </tr>
              ) : (
                paged.map((m) => (
                  <tr key={m.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">{m.name}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{m.subject}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{formatDate(m.created_at)}</td>
                    <td className="px-4 py-5">
                      <Status value={m.status} />
                    </td>
                    <td className="px-6 py-5">
                      <button onClick={() => setSelected(m)} className="text-xs font-bold text-[#ff7000]">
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

      {selected && <MessageDetailModal message={selected} onClose={() => setSelected(null)} canUpdate={canUpdate} />}
    </>
  );
}

function MessageDetailModal({
  message,
  onClose,
  canUpdate
}: {
  message: ContactMessageRecord;
  onClose: () => void;
  canUpdate: boolean;
}) {
  const [status, setStatus] = useState(message.status);
  const [adminNotes, setAdminNotes] = useState(message.admin_notes ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function save(nextStatus: string) {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", message.id);
    fd.set("status", nextStatus);
    fd.set("adminNotes", adminNotes);
    startTransition(async () => {
      const result = await updateContactMessageStatus(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setStatus(nextStatus);
    });
  }

  return (
    <Modal open onClose={onClose} title="Contact message">
      <div className="space-y-5">
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
        <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
          <p className="font-bold text-[#193229]">{message.name}</p>
          <p className="mt-1 flex items-center gap-2 text-[#65756c]">
            <Mail size={13} /> {message.email}
          </p>
          <p className="mt-1 flex items-center gap-2 text-[#65756c]">
            <Phone size={13} /> {message.phone}
          </p>
          <p className="mt-1 flex items-center gap-2 text-[#65756c]">
            <Tag size={13} /> {message.subject}
          </p>
          <div className="mt-3">
            <Status value={status} />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold">Message</p>
          <p className="rounded-xl border border-[#d8e3d9] bg-white p-4 text-sm leading-6 whitespace-pre-wrap text-[#374151]">
            {message.message}
          </p>
        </div>

        <label className="block text-sm font-bold">
          Admin notes <span className="font-normal text-[#89968e]">(optional)</span>
          <textarea
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            rows={3}
            disabled={!canUpdate}
            className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000] disabled:opacity-60"
          />
        </label>

        {canUpdate && (
          <div className="flex flex-wrap gap-3">
            {status !== "Read" && (
              <button onClick={() => save("Read")} disabled={pending} className={secondaryClass}>
                Mark Read
              </button>
            )}
            {status !== "Replied" && (
              <button onClick={() => save("Replied")} disabled={pending} className={buttonClass}>
                Mark Replied
              </button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
