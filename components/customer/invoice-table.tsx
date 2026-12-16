"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Download, Eye } from "lucide-react";
import { PortalCard, PortalShell, PortalSectionHeading } from "@/components/customer/portal-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { InvoiceViewModal } from "@/components/admin/invoice-view-modal";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";

function Status({ value }: { value: string }) {
  const tone =
    value === "PAID"
      ? "bg-[#e1f2e5] text-[#378258]"
      : value === "OUTSTANDING"
        ? "bg-[#f9e4e0] text-[#b4574a]"
        : "bg-[rgba(255,112,0,0.1)] text-[#ff7000]";
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold ${tone}`}>
      {value === "PAID" ? "Paid" : value === "OUTSTANDING" ? "Outstanding" : value}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function invoiceNumber(n: number) {
  return `INV-${n}`;
}

export function InvoiceTable({ invoices, focusInvoiceId }: { invoices: InvoiceRecord[]; focusInvoiceId?: string }) {
  const { name } = useWorkshopBranding();
  const focused = focusInvoiceId ? invoices.find((i) => i.id === focusInvoiceId) : undefined;
  const [viewing, setViewing] = useState<InvoiceRecord | null>(focused ?? null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (focusInvoiceId) window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear the focus query param once, not on every render
  }, []);

  const paidTotal = invoices.filter((i) => i.status === "PAID").reduce((sum, i) => sum + i.amount, 0);
  const outstandingTotal = invoices.filter((i) => i.status === "OUTSTANDING").reduce((sum, i) => sum + i.amount, 0);

  const totalPages = Math.max(1, Math.ceil(invoices.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = invoices.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <PortalShell activeSection="invoices" title="Invoices & payments" eyebrow="Your records">
      <PortalSectionHeading
        eyebrow="Your records"
        title="Invoices & payments"
        description={`Review workshop invoices and payment status. Payments are handled in person at the ${name} workshop.`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <PortalCard className="p-5">
          <p className="text-sm font-semibold text-[#65756c]">Total invoices</p>
          <p className="mt-2 text-3xl font-black">{invoices.length}</p>
        </PortalCard>
        <PortalCard className="p-5">
          <p className="text-sm font-semibold text-[#65756c]">Paid</p>
          <p className="mt-2 text-3xl font-black text-[#39865a]">${paidTotal.toFixed(2)}</p>
        </PortalCard>
        <PortalCard className="p-5">
          <p className="text-sm font-semibold text-[#65756c]">Outstanding</p>
          <p className="mt-2 text-3xl font-black text-[#ff7000]">${outstandingTotal.toFixed(2)}</p>
        </PortalCard>
      </div>
      <PortalCard className="overflow-hidden">
        {invoices.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-[#65756c]">
            No invoices yet. They&apos;ll appear here once a service is completed.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-1.5 px-6 pt-4 text-xs font-semibold text-[#89968e] sm:hidden">
              Swipe left to see more <ArrowRight size={12} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] table-fixed border-collapse text-left">
                <colgroup>
                  <col className="w-[18%]" />
                  <col className="w-[22%]" />
                  <col className="w-[16%]" />
                  <col className="w-[13%]" />
                  <col className="w-[14%]" />
                  <col className="w-[17%]" />
                </colgroup>
                <thead className="border-b border-[#e2ebe3] bg-[#f7faf6] text-xs font-black tracking-[0.08em] text-[#7b8a80] uppercase">
                  <tr>
                    <th className="px-6 py-4 font-black">Invoice</th>
                    <th className="px-4 py-4 font-black">Service</th>
                    <th className="px-4 py-4 font-black">Date</th>
                    <th className="px-4 py-4 text-right font-black">Amount</th>
                    <th className="px-4 py-4 font-black">Status</th>
                    <th className="px-6 py-4 font-black">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4ebe5]">
                  {paged.map((invoice) => (
                    <tr key={invoice.id} className="align-middle transition hover:bg-[#fbfcfa]">
                      <td className="truncate px-6 py-5 text-base font-bold">{invoiceNumber(invoice.invoice_no)}</td>
                      <td className="truncate px-4 py-5 text-sm text-[#65756c]">
                        {invoice.items.length > 1
                          ? `${invoice.items[0].title} +${invoice.items.length - 1} more`
                          : (invoice.items[0]?.title ?? invoice.service?.title ?? "—")}
                      </td>
                      <td className="truncate px-4 py-5 text-sm text-[#65756c]">{formatDate(invoice.created_at)}</td>
                      <td className="px-4 py-5 text-right text-base font-black">${invoice.amount.toFixed(2)}</td>
                      <td className="px-4 py-5">
                        <Status value={invoice.status} />
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewing(invoice)}
                            title="View Invoice"
                            aria-label={`View invoice ${invoiceNumber(invoice.invoice_no)}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d7e1da] bg-white/70 text-[#385549] transition hover:-translate-y-0.5 hover:border-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]"
                          >
                            <Eye size={17} />
                          </button>
                          <a
                            href={`/account/invoices/${invoice.id}/pdf`}
                            title="Download Invoice"
                            aria-label={`Download invoice ${invoiceNumber(invoice.invoice_no)}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d7e1da] bg-white/70 text-[#ff7000] transition hover:-translate-y-0.5 hover:border-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]"
                          >
                            <Download size={17} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Pagination page={currentPage} totalItems={invoices.length} onChange={setPage} />
      </PortalCard>

      {viewing && <InvoiceViewModal invoice={viewing} onClose={() => setViewing(null)} />}
    </PortalShell>
  );
}
