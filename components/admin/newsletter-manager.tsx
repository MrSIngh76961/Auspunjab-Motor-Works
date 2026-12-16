"use client";

import { startTransition, useState } from "react";
import { SectionTitle } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { removeNewsletterSubscriber } from "@/app/actions/newsletter-admin";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { NewsletterSubscriberRecord } from "@/lib/newsletter/dal";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export function NewsletterManager({
  title,
  description,
  navTitle,
  subscribers
}: {
  title: string;
  description: string;
  navTitle: string;
  subscribers: NewsletterSubscriberRecord[];
}) {
  const currentUser = useCurrentUser();
  const canDelete = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "newsletter", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [rows, setRows] = useState(subscribers);

  const active = rows.filter((s) => !s.unsubscribed_at);
  const q = search.trim().toLowerCase();
  const filtered = q === "" ? rows : rows.filter((s) => s.email.toLowerCase().includes(q));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function remove(id: string) {
    setRemovingId(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const result = await removeNewsletterSubscriber(undefined, fd);
      setRemovingId(null);
      if (!result?.error) setRows((prev) => prev.filter((r) => r.id !== id));
    });
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <p className="mb-4 text-sm font-bold text-[#385549]">
        {active.length} active subscriber{active.length === 1 ? "" : "s"}
      </p>

      <div className="mb-4">
        <input
          placeholder="Search by email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Email</th>
                <th className="px-4 py-4">Subscribed</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    {rows.length === 0 ? "No subscribers yet." : "No subscribers match your search."}
                  </td>
                </tr>
              ) : (
                paged.map((s) => (
                  <tr key={s.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 text-sm font-bold">{s.email}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{formatDate(s.created_at)}</td>
                    <td className="px-6 py-5">
                      {canDelete && (
                        <button
                          onClick={() => remove(s.id)}
                          disabled={removingId === s.id}
                          className="text-xs font-bold text-[#b24f43] disabled:opacity-60"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>
    </>
  );
}
