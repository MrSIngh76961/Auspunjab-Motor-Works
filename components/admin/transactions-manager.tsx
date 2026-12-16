"use client";

import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { InvoiceViewModal } from "@/components/admin/invoice-view-modal";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { TransactionRecord } from "@/lib/transactions/dal";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function transactionNumber(n: number) {
  return `TXN-${n}`;
}

function invoiceNumber(n: number) {
  return `INV-${n}`;
}

export function TransactionsManager({
  title,
  description,
  navTitle,
  transactions
}: {
  title: string;
  description: string;
  navTitle: string;
  transactions: TransactionRecord[];
}) {
  const currentUser = useCurrentUser();
  const canDownload = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "transactions", "download");

  const [viewing, setViewing] = useState<TransactionRecord | null>(null);
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const methods = Array.from(new Set(transactions.map((t) => t.payment_method).filter(Boolean))).sort();
  const q = search.trim().toLowerCase();

  function matchesSearch(t: TransactionRecord) {
    if (q === "") return true;
    return (
      transactionNumber(t.transaction_no).toLowerCase().includes(q) ||
      String(t.transaction_no).includes(q) ||
      (t.invoice ? invoiceNumber(t.invoice.invoice_no).toLowerCase().includes(q) : false) ||
      (t.invoice ? String(t.invoice.invoice_no).includes(q) : false) ||
      (t.invoice?.customer?.name ?? "").toLowerCase().includes(q)
    );
  }

  function matchesPeriod(t: TransactionRecord) {
    const day = t.created_at.slice(0, 10);
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  }

  const dateRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const filtersActive = q !== "" || method !== "" || dateFrom !== "" || dateTo !== "";

  const filtered = transactions.filter(
    (t) => matchesSearch(t) && (method === "" || t.payment_method === method) && matchesPeriod(t)
  );

  const filteredTotal = filtered.reduce((sum, t) => sum + t.amount, 0);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function clearFilters() {
    setSearch("");
    setMethod("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <label className="flex-1 text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          Search
          <input
            placeholder="Txn no., invoice no. or customer"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full min-w-56 rounded-xl border border-[#d7e2d8] bg-white px-4 text-base font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        <label className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          Payment method
          <select
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#d7e2d8] bg-white px-4 text-sm font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          >
            <option value="">All methods</option>
            {methods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          Select period — from
          <input
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#d7e2d8] bg-white px-4 text-sm font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        <label className="text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
          To
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#d7e2d8] bg-white px-4 text-sm font-normal text-[#17342b] normal-case outline-none focus:border-[#ff7000]"
          />
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-12 rounded-xl border border-[#d7e2d8] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000]"
          >
            Clear
          </button>
        )}
      </div>
      {dateRangeInvalid && (
        <p className="mb-4 -mt-1 text-xs font-semibold text-red-600">&ldquo;From&rdquo; date must be on or before the &ldquo;To&rdquo; date.</p>
      )}

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-[#f7faf6] text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
              <tr>
                <th className="px-6 py-4">Transaction</th>
                <th className="px-4 py-4">Invoice</th>
                <th className="px-4 py-4">Customer</th>
                <th className="px-4 py-4">Payment method</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4 text-right">Amount</th>
                <th className="px-4 py-4">Invoice status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ece5]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-[#65776c]">
                    {transactions.length === 0 ? "No transactions yet." : "No transactions match these filters."}
                  </td>
                </tr>
              ) : (
                paged.map((t) => (
                  <tr key={t.id} className="hover:bg-[#fbfcf9]">
                    <td className="px-6 py-5 font-bold">{transactionNumber(t.transaction_no)}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{t.invoice ? invoiceNumber(t.invoice.invoice_no) : "—"}</td>
                    <td className="px-4 py-5 text-sm">{t.invoice?.customer?.name ?? "—"}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{t.payment_method}</td>
                    <td className="px-4 py-5 text-sm text-[#65776c]">{formatDate(t.created_at)}</td>
                    <td className="px-4 py-5 text-right font-black">${t.amount.toFixed(2)}</td>
                    <td className="px-4 py-5">
                      <Status value={t.invoice?.status ?? "PAID"} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(t)}
                          disabled={!t.invoice}
                          title="View"
                          aria-label="View"
                          className="rounded-lg p-2 text-[#356051] hover:bg-[#eaf2eb] disabled:opacity-40"
                        >
                          <Eye size={17} />
                        </button>
                        {canDownload && (
                          <a
                            href={`/admin/transactions/${t.id}/pdf`}
                            title="Download"
                            aria-label="Download"
                            className="rounded-lg p-2 text-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]"
                          >
                            <Download size={17} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5ece5] bg-[#f7faf6] px-6 py-4 text-sm">
          <span className="font-bold text-[#385549]">
            {filtered.length} record{filtered.length === 1 ? "" : "s"}
          </span>
          <span className="font-black text-[#17342b]">Total: ${filteredTotal.toFixed(2)}</span>
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>

      {viewing?.invoice && (
        <InvoiceViewModal
          invoice={viewing.invoice}
          receipt={{ transaction_no: viewing.transaction_no, payment_method: viewing.payment_method, created_at: viewing.created_at }}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  );
}
