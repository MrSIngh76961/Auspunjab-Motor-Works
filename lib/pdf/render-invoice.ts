import "server-only";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePdfDocument } from "@/lib/pdf/invoice-document";
import { getInvoicePdfBranding } from "@/lib/pdf/branding";
import type { InvoiceRecord } from "@/lib/invoices/dal";

export async function renderInvoicePdfBuffer(
  invoice: InvoiceRecord,
  receipt?: { transaction_no: number; payment_method: string; created_at: string }
): Promise<Buffer> {
  const branding = await getInvoicePdfBranding();
  return renderToBuffer(
    createElement(InvoicePdfDocument, { invoice, receipt, branding }) as Parameters<typeof renderToBuffer>[0]
  );
}
