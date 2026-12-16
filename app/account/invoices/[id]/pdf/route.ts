import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { getMyInvoiceById } from "@/lib/invoices/dal";
import { InvoicePdfDocument } from "@/lib/pdf/invoice-document";
import { getInvoicePdfBranding } from "@/lib/pdf/branding";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [invoice, branding] = await Promise.all([getMyInvoiceById(id), getInvoicePdfBranding()]);
  if (!invoice) return new Response("Not found", { status: 404 });

  const buffer = await renderToBuffer(createElement(InvoicePdfDocument, { invoice, branding }) as Parameters<typeof renderToBuffer>[0]);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="INV-${invoice.invoice_no}.pdf"`
    }
  });
}
