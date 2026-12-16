import { verifyAdminAction } from "@/lib/auth/dal";
import { getInvoiceByIdAdmin } from "@/lib/invoices/dal";
import { renderInvoicePdfBuffer } from "@/lib/pdf/render-invoice";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await verifyAdminAction("invoices", "download");
  const { id } = await params;

  const invoice = await getInvoiceByIdAdmin(id);
  if (!invoice) return new Response("Not found", { status: 404 });

  const buffer = await renderInvoicePdfBuffer(invoice);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.doc_type === "QUOTE" ? "QUO" : "INV"}-${invoice.invoice_no}.pdf"`
    }
  });
}
