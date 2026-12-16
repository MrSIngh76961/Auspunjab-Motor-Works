"use client";

import { CheckCircle2, Mail, MapPin, Phone } from "lucide-react";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";

type ReceiptInfo = {
  transaction_no: number;
  payment_method: string;
  created_at: string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

/** The amount actually billed for a line: unit price × quantity, after its discount. */
function billedAmount(line: { amount: number; quantity: number; discount_percent: number }): number {
  return Math.round(line.amount * line.quantity * (1 - line.discount_percent / 100) * 100) / 100;
}

export function InvoiceTemplate({ invoice, receipt }: { invoice: InvoiceRecord; receipt?: ReceiptInfo }) {
  const isReceipt = !!receipt;
  const isQuote = !isReceipt && invoice.doc_type === "QUOTE";
  const docPrefix = isReceipt ? "TXN" : isQuote ? "QUO" : "INV";
  const branding = useWorkshopBranding();
  const lines =
    invoice.items.length > 0
      ? invoice.items
      : [{ title: invoice.service?.title ?? "Service", amount: invoice.amount, quantity: 1, discount_percent: 0 }];
  const subtotal = lines.reduce((sum, l) => sum + l.amount * l.quantity, 0);
  const postDiscountTotal = lines.reduce((sum, l) => sum + billedAmount(l), 0);
  const discountTotal = Math.round((subtotal - postDiscountTotal) * 100) / 100;
  const gstAmount = invoice.gst_percent > 0 ? Math.round(postDiscountTotal * (invoice.gst_percent / 100) * 100) / 100 : 0;

  return (
    <div className="mx-auto max-w-3xl bg-white p-5 text-[#173329] shadow-[0_10px_40px_rgba(0,0,0,0.08)] sm:p-12 print:max-w-none print:p-0 print:shadow-none">
      <div className="flex flex-col gap-4 border-b border-[#e4ebe5] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- must load eagerly, even off-screen, so it's ready before window.print() fires */}
          <img
            src={branding.logoUrl ?? "/images/logo.jpeg"}
            alt={branding.name}
            loading="eager"
            className="invoice-logo-print relative z-10 h-14 w-14 shrink-0 origin-bottom-right scale-150 object-contain print:scale-100"
          />
          <div className="min-w-0">
            <p className="text-lg font-black tracking-tight uppercase">{branding.name}</p>
          </div>
        </div>
        <div className="sm:text-right">
          <h1 className="text-2xl font-black tracking-tight text-[#ff7000] uppercase sm:text-3xl">
            {isReceipt ? "Receipt" : isQuote ? "Quotation" : "Invoice"}
          </h1>
          {branding.website && <p className="mt-1 text-xs text-[#65756c]">{branding.website}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-black tracking-[0.14em] text-[#89968e] uppercase">
            {isReceipt ? "Received from" : isQuote ? "Quote for" : "Invoice to"}
          </p>
          <p className="mt-2 font-bold">{invoice.customer?.name ?? "Unknown customer"}</p>
          {invoice.customer?.phone && <p className="text-sm text-[#65756c]">{invoice.customer.phone}</p>}
          {invoice.customer?.email && <p className="text-sm text-[#65756c]">{invoice.customer.email}</p>}
        </div>
        <div className="text-sm sm:text-right">
          <p>
            <span className="font-bold">{isReceipt ? "Receipt no" : isQuote ? "Quote no" : "Invoice no"}:</span>{" "}
            {isReceipt ? `TXN-${receipt.transaction_no}` : `${docPrefix}-${invoice.invoice_no}`}
          </p>
          <p className="mt-1">
            <span className="font-bold">Date:</span> {formatDate(isReceipt ? receipt.created_at : invoice.created_at)}
          </p>
          {invoice.vehicle && (
            <p className="mt-1">
              <span className="font-bold">Vehicle:</span> {invoice.vehicle.make} {invoice.vehicle.model} &middot;{" "}
              {invoice.vehicle.registration_number}
            </p>
          )}
          {invoice.vehicle?.odometer_reading != null && (
            <p className="mt-1">
              <span className="font-bold">Odometer:</span> {invoice.vehicle.odometer_reading.toLocaleString()} km
            </p>
          )}
          {isReceipt && (
            <p className="mt-1">
              <span className="font-bold">Invoice ref:</span> INV-{invoice.invoice_no}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-[#e4ebe5] print:overflow-visible">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-[#193b2e] text-xs font-black tracking-[0.08em] text-white uppercase">
            <tr>
              <th className="px-4 py-1 whitespace-nowrap">#</th>
              <th className="w-full px-4 py-1">Description</th>
              <th className="px-4 py-1 text-right whitespace-nowrap">Qty</th>
              <th className="px-4 py-1 whitespace-nowrap">Discount</th>
              <th className="px-4 py-1 text-right whitespace-nowrap">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="border-t border-[#e4ebe5]">
                <td className="px-4 py-1 whitespace-nowrap">{i + 1}</td>
                <td className="px-4 py-1">
                  {line.title}
                  {i === 0 && invoice.appointment && (
                    <span className="mt-1 block text-xs text-[#89968e]">
                      {formatDate(invoice.appointment.appointment_date)} &middot; {invoice.appointment.slot_label}
                    </span>
                  )}
                </td>
                <td className="px-4 py-1 text-right whitespace-nowrap text-[#65756c]">
                  {line.quantity} &times; ${line.amount.toFixed(2)}
                </td>
                <td className="px-4 py-1 whitespace-nowrap text-[#65756c]">
                  {line.discount_percent > 0 ? `${line.discount_percent}%` : "—"}
                </td>
                <td className="px-4 py-1 text-right whitespace-nowrap font-bold">
                  {line.discount_percent > 0 && (
                    <span className="mr-1.5 text-xs font-normal text-[#89968e] line-through">${(line.amount * line.quantity).toFixed(2)}</span>
                  )}
                  ${billedAmount(line).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex justify-end">
        <div className="w-full max-w-xs space-y-1 rounded-xl bg-[#f7faf6] p-2.5">
          <div className="flex justify-between text-sm text-[#65756c]">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          {discountTotal > 0 && (
            <div className="flex justify-between text-sm text-[#b24f43]">
              <span>Discount</span>
              <span>-${discountTotal.toFixed(2)}</span>
            </div>
          )}
          {gstAmount > 0 && (
            <div className="flex justify-between text-sm text-[#65756c]">
              <span>GST ({invoice.gst_percent}%)</span>
              <span>${gstAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#e4ebe5] pt-1.5 text-base font-black">
            <span>Total</span>
            <span>${invoice.amount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {isReceipt ? (
        <div className="mt-2 flex items-center justify-between rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-5 py-2">
          <div>
            <p className="text-xs font-black tracking-[0.14em] text-[#2f8a55] uppercase">Payment method</p>
            <p className="mt-1 font-bold text-[#193229]">{receipt.payment_method}</p>
          </div>
          <p className="flex items-center gap-2 text-sm font-black text-[#2f8a55] uppercase">
            <CheckCircle2 size={18} /> Paid
          </p>
        </div>
      ) : isQuote ? (
        <div className="mt-2 rounded-xl border border-[rgba(255,112,0,0.3)] bg-[rgba(255,112,0,0.06)] px-5 py-2 text-sm font-black tracking-[0.1em] text-[#ff7000] uppercase">
          Estimate — no payment due
        </div>
      ) : (
        <div className="mt-2 rounded-xl border border-[rgba(255,112,0,0.3)] bg-[rgba(255,112,0,0.06)] px-5 py-2 text-sm font-black tracking-[0.1em] text-[#ff7000] uppercase">
          {invoice.status === "PAID" ? "Paid" : "Payment outstanding"}
        </div>
      )}

      {!isReceipt && invoice.notes && (
        <div className="mt-1.5 rounded-xl border border-[#e4ebe5] bg-[#f7faf6] px-5 py-2">
          <p className="text-xs font-black tracking-[0.14em] text-[#89968e] uppercase">Mechanic notes</p>
          <p className="mt-1.5 text-sm whitespace-pre-line text-[#385549]">{invoice.notes}</p>
        </div>
      )}

      {!isReceipt && !isQuote && invoice.status !== "PAID" && branding.bankAccountNumber && (
        <div className="mt-1.5 rounded-xl border border-[#e4ebe5] bg-[#f7faf6] px-5 py-2">
          <p className="text-xs font-black tracking-[0.14em] text-[#89968e] uppercase">Bank transfer details</p>
          <div className="mt-1.5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div>
              <p className="text-xs text-[#65756c]">Account name</p>
              <p className="font-bold">{branding.bankAccountName}</p>
            </div>
            <div>
              <p className="text-xs text-[#65756c]">BSB</p>
              <p className="font-bold">{branding.bankBsb}</p>
            </div>
            <div>
              <p className="text-xs text-[#65756c]">Account number</p>
              <p className="font-bold">{branding.bankAccountNumber}</p>
            </div>
          </div>
        </div>
      )}

      <p className="mt-2 text-sm font-semibold text-[#193229]">Thank you for choosing {branding.name}!</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#e4ebe5] pt-3 text-xs text-[#65756c]">
        <span className="flex items-center gap-1.5">
          <Phone size={13} /> {branding.phone}
        </span>
        {branding.landline && (
          <span className="flex items-center gap-1.5">
            <Phone size={13} /> {branding.landline}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <Mail size={13} /> {branding.email}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin size={13} /> {branding.address}
        </span>
      </div>
    </div>
  );
}
