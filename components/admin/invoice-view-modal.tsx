"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { InvoiceTemplate } from "@/components/admin/invoice-template";
import type { InvoiceRecord } from "@/lib/invoices/dal";

export function InvoiceViewModal({
  invoice,
  receipt,
  onClose,
  silent = false
}: {
  invoice: InvoiceRecord;
  receipt?: { transaction_no: number; payment_method: string; created_at: string };
  onClose: () => void;
  /** Renders off-screen and opens the print dialog straight away, for a one-click "print" action from a list row — the admin never sees the modal itself. */
  silent?: boolean;
}) {
  useEffect(() => {
    if (silent) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [silent]);

  useEffect(() => {
    if (!silent) return;
    const handleAfterPrint = () => onClose();
    window.addEventListener("afterprint", handleAfterPrint);
    const printTimer = setTimeout(() => window.print(), 300);
    // Fallback in case a browser never fires `afterprint` — don't leave the hidden node mounted forever.
    const fallbackTimer = setTimeout(onClose, 60_000);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      clearTimeout(printTimer);
      clearTimeout(fallbackTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onClose identity churn shouldn't restart the print timer
  }, [silent]);

  if (typeof document === "undefined") return null;

  if (silent) {
    return createPortal(
      <div id="invoice-print-portal" className="fixed top-0 left-[-9999px] print:static">
        <InvoiceTemplate invoice={invoice} receipt={receipt} />
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      id="invoice-print-portal"
      className="fixed inset-0 z-[150] overflow-y-auto bg-[#071c15]/60 py-10 backdrop-blur-sm print:static print:overflow-visible print:bg-white print:p-0"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed top-6 right-6 z-[160] flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#193229] shadow-lg transition hover:text-[#ff7000] print:hidden"
      >
        <X size={18} />
      </button>
      <InvoiceTemplate invoice={invoice} receipt={receipt} />
    </div>,
    document.body
  );
}
