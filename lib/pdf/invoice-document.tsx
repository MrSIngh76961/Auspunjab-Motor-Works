import { Circle, Document, Image, Page, Path, Polyline, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import type { InvoicePdfBranding } from "@/lib/pdf/branding";

type ReceiptInfo = {
  transaction_no: number;
  payment_method: string;
  created_at: string;
};

const ORANGE = "#ff7000";
const CHARCOAL = "#173329";
const MUTED = "#65756c";
const BORDER = "#e4ebe5";

function PhoneIcon() {
  return (
    <Svg viewBox="0 0 24 24" style={{ width: 9, height: 9 }}>
      <Path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
        stroke={MUTED}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MailIcon() {
  return (
    <Svg viewBox="0 0 24 24" style={{ width: 9, height: 9 }}>
      <Rect x={2} y={4} width={20} height={16} rx={2} stroke={MUTED} strokeWidth={2} fill="none" />
      <Polyline points="22,7 13.03,12.7 2,7" stroke={MUTED} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function PinIcon() {
  return (
    <Svg viewBox="0 0 24 24" style={{ width: 9, height: 9 }}>
      <Path
        d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
        stroke={MUTED}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={10} r={3} stroke={MUTED} strokeWidth={2} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 10, color: CHARCOAL, fontFamily: "Helvetica", flexDirection: "column" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingBottom: 10
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  // Scaled up from its own 40x40 box (footprint unchanged, so layout next to it doesn't shift) with the transform
  // anchored to the bottom-right corner, so it visually grows toward the top-left.
  logo: { width: 40, height: 40, transform: "scale(1.5)", transformOrigin: "right bottom" },
  brandName: { fontSize: 13, fontWeight: 700 },
  // Pins the title block flush against the row's right edge — relying on justify-content: space-between alone
  // wasn't reliably pushing it there in react-pdf's layout engine.
  titleBox: { alignItems: "flex-end" },
  title: { fontSize: 22, fontWeight: 700, color: ORANGE, textAlign: "right" },
  titleSub: { fontSize: 8, color: MUTED, textAlign: "right", marginTop: 2 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  label: { fontSize: 8, color: "#89968e", fontWeight: 700, textTransform: "uppercase" },
  bold: { fontWeight: 700 },
  muted: { color: MUTED, marginTop: 2 },
  tableWrap: { marginTop: 12, borderWidth: 1, borderColor: BORDER, borderRadius: 4, overflow: "hidden" },
  tableHead: { flexDirection: "row", backgroundColor: "#193b2e" },
  th: { color: "white", fontSize: 8, fontWeight: 700, textTransform: "uppercase", padding: 5 },
  tr: { flexDirection: "row", borderTopWidth: 1, borderTopColor: BORDER },
  td: { padding: 4, fontSize: 9 },
  totalsBox: { marginTop: 10, alignSelf: "flex-end", width: 200, backgroundColor: "#f7faf6", padding: 8, borderRadius: 4 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 4,
    fontWeight: 700,
    fontSize: 11
  },
  statusBand: { marginTop: 6, padding: 6, borderRadius: 4, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bankBox: { marginTop: 6, padding: 6, borderRadius: 4, borderWidth: 1, borderColor: BORDER, backgroundColor: "#f7faf6" },
  thankYou: { marginTop: 6, marginBottom: 6, fontWeight: 700 },
  footer: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 4,
    fontSize: 8,
    color: MUTED
  },
  footerItem: { flexDirection: "row", alignItems: "center", gap: 5 }
});

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

export function InvoicePdfDocument({
  invoice,
  receipt,
  branding
}: {
  invoice: InvoiceRecord;
  receipt?: ReceiptInfo;
  branding: InvoicePdfBranding;
}) {
  const isReceipt = !!receipt;
  const isQuote = !isReceipt && invoice.doc_type === "QUOTE";
  const docPrefix = isReceipt ? "TXN" : isQuote ? "QUO" : "INV";
  const lines =
    invoice.items.length > 0
      ? invoice.items
      : [{ title: invoice.service?.title ?? "Service", amount: invoice.amount, quantity: 1, discount_percent: 0 }];
  const billedAmount = (line: { amount: number; quantity: number; discount_percent: number }) =>
    Math.round(line.amount * line.quantity * (1 - line.discount_percent / 100) * 100) / 100;
  const subtotal = lines.reduce((sum, l) => sum + l.amount * l.quantity, 0);
  const postDiscountTotal = lines.reduce((sum, l) => sum + billedAmount(l), 0);
  const discountTotal = Math.round((subtotal - postDiscountTotal) * 100) / 100;
  const gstAmount = invoice.gst_percent > 0 ? Math.round(postDiscountTotal * (invoice.gst_percent / 100) * 100) / 100 : 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View>
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer's Image (PDF output, not HTML img) has no alt prop */}
              <Image src={branding.logoBuffer} style={styles.logo} />
              <View>
                <Text style={styles.brandName}>{branding.name}</Text>
              </View>
            </View>
            <View style={styles.titleBox}>
              <Text style={styles.title}>{isReceipt ? "RECEIPT" : isQuote ? "QUOTATION" : "INVOICE"}</Text>
              {branding.website && <Text style={styles.titleSub}>{branding.website}</Text>}
            </View>
          </View>

          <View style={styles.metaRow}>
            <View>
              <Text style={styles.label}>{isReceipt ? "Received from" : isQuote ? "Quote for" : "Invoice to"}</Text>
              <Text style={[styles.bold, { marginTop: 6 }]}>{invoice.customer?.name ?? "Unknown customer"}</Text>
              {invoice.customer?.phone && <Text style={styles.muted}>{invoice.customer.phone}</Text>}
              {invoice.customer?.email && <Text style={styles.muted}>{invoice.customer.email}</Text>}
            </View>
            <View style={{ textAlign: "right" }}>
              <Text>
                <Text style={styles.bold}>{isReceipt ? "Receipt no: " : isQuote ? "Quote no: " : "Invoice no: "}</Text>
                {isReceipt ? `TXN-${receipt.transaction_no}` : `${docPrefix}-${invoice.invoice_no}`}
              </Text>
              <Text style={{ marginTop: 4 }}>
                <Text style={styles.bold}>Date: </Text>
                {formatDate(isReceipt ? receipt.created_at : invoice.created_at)}
              </Text>
              {invoice.vehicle && (
                <Text style={{ marginTop: 4 }}>
                  <Text style={styles.bold}>Vehicle: </Text>
                  {invoice.vehicle.make} {invoice.vehicle.model} · {invoice.vehicle.registration_number}
                </Text>
              )}
              {invoice.vehicle?.odometer_reading != null && (
                <Text style={{ marginTop: 4 }}>
                  <Text style={styles.bold}>Odometer: </Text>
                  {invoice.vehicle.odometer_reading.toLocaleString()} km
                </Text>
              )}
              {isReceipt && (
                <Text style={{ marginTop: 4 }}>
                  <Text style={styles.bold}>Invoice ref: </Text>INV-{invoice.invoice_no}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.tableWrap}>
            <View style={styles.tableHead}>
              <Text style={[styles.th, { width: "7%" }]}>#</Text>
              <Text style={[styles.th, { width: "35%" }]}>Description</Text>
              <Text style={[styles.th, { width: "20%", textAlign: "right" }]}>Qty</Text>
              <Text style={[styles.th, { width: "18%" }]}>Discount</Text>
              <Text style={[styles.th, { width: "20%", textAlign: "right" }]}>Amount</Text>
            </View>
            {lines.map((line, i) => (
              <View style={styles.tr} key={i}>
                <Text style={[styles.td, { width: "7%" }]}>{i + 1}</Text>
                <View style={[styles.td, { width: "35%" }]}>
                  <Text>{line.title}</Text>
                  {i === 0 && invoice.appointment && (
                    <Text style={[styles.muted, { fontSize: 8 }]}>
                      {formatDate(invoice.appointment.appointment_date)} · {invoice.appointment.slot_label}
                    </Text>
                  )}
                </View>
                <Text style={[styles.td, styles.muted, { width: "20%", textAlign: "right" }]}>
                  {line.quantity} × ${line.amount.toFixed(2)}
                </Text>
                <Text style={[styles.td, styles.muted, { width: "18%" }]}>
                  {line.discount_percent > 0 ? `${line.discount_percent}%` : "—"}
                </Text>
                <Text style={[styles.td, styles.bold, { width: "20%", textAlign: "right" }]}>${billedAmount(line).toFixed(2)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text style={styles.muted}>Subtotal</Text>
              <Text style={styles.muted}>${subtotal.toFixed(2)}</Text>
            </View>
            {discountTotal > 0 && (
              <View style={styles.totalsRow}>
                <Text style={[styles.muted, { color: ORANGE }]}>Discount</Text>
                <Text style={[styles.muted, { color: ORANGE }]}>-${discountTotal.toFixed(2)}</Text>
              </View>
            )}
            {gstAmount > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.muted}>GST ({invoice.gst_percent}%)</Text>
                <Text style={styles.muted}>${gstAmount.toFixed(2)}</Text>
              </View>
            )}
            <View style={styles.grandRow}>
              <Text>Total</Text>
              <Text>${invoice.amount.toFixed(2)}</Text>
            </View>
          </View>

          {isReceipt ? (
            <View style={[styles.statusBand, { backgroundColor: "#eafaf0" }]}>
              <View>
                <Text style={[styles.label, { color: "#2f8a55" }]}>Payment method</Text>
                <Text style={[styles.bold, { marginTop: 4 }]}>{receipt.payment_method}</Text>
              </View>
              <Text style={{ color: "#2f8a55", fontWeight: 700, textTransform: "uppercase" }}>Paid</Text>
            </View>
          ) : isQuote ? (
            <View style={[styles.statusBand, { backgroundColor: "rgba(255,112,0,0.08)" }]}>
              <Text style={{ color: ORANGE, fontWeight: 700, textTransform: "uppercase" }}>Estimate — no payment due</Text>
            </View>
          ) : (
            <View style={[styles.statusBand, { backgroundColor: "rgba(255,112,0,0.08)" }]}>
              <Text style={{ color: ORANGE, fontWeight: 700, textTransform: "uppercase" }}>
                {invoice.status === "PAID" ? "Paid" : "Payment outstanding"}
              </Text>
            </View>
          )}

          {!isReceipt && invoice.notes && (
            <View style={styles.bankBox}>
              <Text style={styles.label}>Mechanic notes</Text>
              <Text style={[{ marginTop: 6 }]}>{invoice.notes}</Text>
            </View>
          )}

          {!isReceipt && !isQuote && invoice.status !== "PAID" && branding.bankAccountNumber && (
            <View style={styles.bankBox}>
              <Text style={styles.label}>Bank transfer details</Text>
              <View style={{ marginTop: 6, flexDirection: "row", gap: 24 }}>
                <View>
                  <Text style={styles.muted}>Account name</Text>
                  <Text style={styles.bold}>{branding.bankAccountName}</Text>
                </View>
                <View>
                  <Text style={styles.muted}>BSB</Text>
                  <Text style={styles.bold}>{branding.bankBsb}</Text>
                </View>
                <View>
                  <Text style={styles.muted}>Account number</Text>
                  <Text style={styles.bold}>{branding.bankAccountNumber}</Text>
                </View>
              </View>
            </View>
          )}

          <Text style={styles.thankYou}>Thank you for choosing {branding.name}!</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerItem}>
            <PhoneIcon />
            <Text>{branding.phone}</Text>
          </View>
          {branding.landline && (
            <View style={styles.footerItem}>
              <PhoneIcon />
              <Text>{branding.landline}</Text>
            </View>
          )}
          <View style={styles.footerItem}>
            <MailIcon />
            <Text>{branding.email}</Text>
          </View>
          <View style={styles.footerItem}>
            <PinIcon />
            <Text>{branding.address}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
