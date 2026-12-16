import { createServiceClient } from "@/lib/supabase/server";
import { getOverdueInvoicesForReminder } from "@/lib/invoices/dal";
import { sendEmail } from "@/lib/email/send";
import { overdueInvoiceReminderEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/email/util";
import { notifyAllAdmins } from "@/lib/notifications/create";

const REMINDER_THRESHOLD_DAYS = 15;

/**
 * Hit daily by a VPS crontab entry (not Vercel Cron -- this app isn't hosted there). Sends an
 * "invoice overdue" reminder to the customer on any OUTSTANDING invoice every REMINDER_THRESHOLD_DAYS
 * since creation (or since the last reminder), repeating for as long as the invoice stays
 * OUTSTANDING -- then tells admins in-app (bell only, no admin email for this one) which invoices
 * got reminded this run.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createServiceClient();
  const appUrl = await getAppUrl();
  const onlyInvoiceId = new URL(request.url).searchParams.get("invoiceId") ?? undefined;
  const invoices = await getOverdueInvoicesForReminder(REMINDER_THRESHOLD_DAYS, onlyInvoiceId);

  const reminded: { invoiceNo: number; name: string }[] = [];
  const skippedNoEmail: number[] = [];

  for (const invoice of invoices) {
    if (!invoice.customer?.email) {
      skippedNoEmail.push(invoice.invoice_no);
      continue;
    }

    const daysOverdue = Math.floor((Date.now() - new Date(invoice.created_at).getTime()) / (24 * 60 * 60 * 1000));
    const email = await overdueInvoiceReminderEmail({
      name: invoice.customer.name,
      invoiceNumber: `INV-${invoice.invoice_no}`,
      amountLabel: `$${invoice.amount.toFixed(2)}`,
      daysOverdue,
      invoicesUrl: `${appUrl}/account/invoices?focus=${invoice.id}`
    });
    await sendEmail({ to: invoice.customer.email, ...email, notificationKey: "invoice_overdue_reminder", userId: invoice.customer_id });

    await supabase.from("invoices").update({ reminder_sent_at: new Date().toISOString() }).eq("id", invoice.id);
    reminded.push({ invoiceNo: invoice.invoice_no, name: invoice.customer.name });
  }

  if (reminded.length > 0) {
    const list = reminded.map((r) => `INV-${r.invoiceNo} (${r.name})`).join(", ");
    await notifyAllAdmins({
      category: "Invoices",
      title: "Overdue invoice reminders sent",
      message: `Sent a 15-day overdue reminder to ${reminded.length} customer${reminded.length > 1 ? "s" : ""}: ${list}.`,
      actionPath: "/admin/invoices",
      resource: "invoices"
    });
  }

  return Response.json({ ok: true, reminded: reminded.length, skippedNoEmail: skippedNoEmail.length });
}
