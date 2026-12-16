import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { verifyAdminAction } from "@/lib/auth/dal";
import { getTransactionByIdAdmin } from "@/lib/transactions/dal";
import { InvoicePdfDocument } from "@/lib/pdf/invoice-document";
import { getInvoicePdfBranding } from "@/lib/pdf/branding";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await verifyAdminAction("transactions", "download");
  const { id } = await params;

  const [transaction, branding] = await Promise.all([getTransactionByIdAdmin(id), getInvoicePdfBranding()]);
  if (!transaction || !transaction.invoice) return new Response("Not found", { status: 404 });

  const buffer = await renderToBuffer(
    createElement(InvoicePdfDocument, {
      invoice: transaction.invoice,
      receipt: {
        transaction_no: transaction.transaction_no,
        payment_method: transaction.payment_method,
        created_at: transaction.created_at
      },
      branding
    }) as Parameters<typeof renderToBuffer>[0]
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="TXN-${transaction.transaction_no}.pdf"`
    }
  });
}
