"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  FileText,
  Plus,
  ShieldAlert,
  Star,
  TrendingUp,
  UserPlus,
  Users,
  WalletCards,
  Wrench
} from "lucide-react";
import { startTransition, useActionState, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminCard, AdminShell } from "@/components/admin/admin-shell";
import { Modal } from "@/components/ui/modal";
import { todayInMelbourne, shiftDate, melbourneStartOfMonth } from "@/lib/datetime/melbourne";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";
import { ServicesManager } from "@/components/admin/services-manager";
import type { AdminServiceRecord } from "@/lib/services/dal";
import { CalendarManager } from "@/components/admin/calendar-manager";
import type { AdminSlotStatus, SlotDef } from "@/lib/slots/dal";
import { OffersManager } from "@/components/admin/offers-manager";
import type { AdminOfferRecord } from "@/lib/offers/dal";
import { AppointmentsManager } from "@/components/admin/appointments-manager";
import type { AdminAppointmentRecord } from "@/lib/appointments/dal";
import { QuickBookingsManager } from "@/components/admin/quick-bookings-manager";
import type { QuickBookingRecord } from "@/lib/quick-bookings/dal";
import { MessagesManager } from "@/components/admin/messages-manager";
import type { ContactMessageRecord } from "@/lib/contact/dal";
import { NewsletterManager } from "@/components/admin/newsletter-manager";
import type { NewsletterSubscriberRecord } from "@/lib/newsletter/dal";
import { InvoicesManager } from "@/components/admin/invoices-manager";
import type { InvoiceRecord, UninvoicedAppointment } from "@/lib/invoices/dal";
import type { ServiceOption } from "@/lib/services/dal";
import { TransactionsManager } from "@/components/admin/transactions-manager";
import type { TransactionRecord } from "@/lib/transactions/dal";
import { CustomersManager } from "@/components/admin/customers-manager";
import type { CustomerRecord } from "@/lib/customers/dal";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import type { ReviewRecord } from "@/lib/reviews/dal";
import type { AdminVehicleRecord } from "@/lib/vehicles/dal";
import type { NotificationRecord } from "@/lib/notifications/dal";
import { sendNotificationToAllCustomers, type SendNotificationFormState } from "@/app/actions/notifications";
import { SettingsManager } from "@/components/admin/settings-manager";
import { HelpGuideManager } from "@/components/admin/help-guide";
import { StaffManager } from "@/components/admin/staff-manager";
import type { StaffAccountRecord } from "@/lib/staff/dal";
import { hasSectionAccess, hasActionAccess } from "@/lib/auth/admin-permissions";
import type {
  WorkshopProfile,
  WorkingHoursRow,
  NotificationSettings,
  AdminNotificationSettings,
  AppointmentSettings
} from "@/lib/settings/dal";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

const GREEN_STATUSES = new Set(["Paid", "Confirmed", "Active", "Published", "CONFIRMED", "COMPLETED", "PAID", "Converted", "PUBLISHED"]);
const RED_STATUSES = new Set(["Outstanding", "Cancelled", "Expired", "Disabled", "REJECTED", "CANCELLED", "NO_SHOW", "HIDDEN"]);
const statusClass = (value: string) =>
  GREEN_STATUSES.has(value)
    ? "bg-[#e2f3e5] text-[#318055]"
    : RED_STATUSES.has(value)
      ? "bg-[#f8e1dd] text-[#b24f43]"
      : "bg-[rgba(255,112,0,0.1)] text-[#ff7000]";
function statusLabel(value: string) {
  return /^[A-Z_]+$/.test(value)
    ? value
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : value;
}
export function Status({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold ${statusClass(value)}`}>{statusLabel(value)}</span>;
}
export function SectionTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">{eyebrow}</p>
        <h2 className="font-display mt-2 text-3xl leading-[1.05] text-[#17342b] uppercase md:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
const rowActions = (
  <Link
    href="/admin/appointments"
    title="View in Appointments"
    aria-label="View in Appointments"
    className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-[#356051] hover:bg-[#eaf2eb]"
  >
    <Eye size={17} /> View
  </Link>
);
const customerKpis = [
  { icon: Users, label: "Total customers", value: "1,284" },
  { icon: UserPlus, label: "New this month", value: "86" },
  { icon: CheckCircle2, label: "Active", value: "1,104" },
  { icon: TrendingUp, label: "Returning", value: "642" }
];

function paymentGroup(method: string) {
  if (method === "Cash") return "Cash";
  if (method === "Card" || method === "EFTPOS") return "Card/EFTPOS";
  return "Other";
}

const PAYMENT_COLORS: Record<string, string> = { Cash: "#478f6a", "Card/EFTPOS": "#ff7000", Other: "#8a968f" };

function financialYearStart(isoDate: string) {
  const [y, m] = isoDate.slice(0, 7).split("-").map(Number);
  return m >= 7 ? y : y - 1;
}

export function AdminDashboard({
  appointments,
  customerCount,
  invoices,
  vehicleCount,
  transactions
}: {
  appointments: AdminAppointmentRecord[];
  customerCount: number;
  invoices: InvoiceRecord[];
  vehicleCount: number;
  transactions: TransactionRecord[];
}) {
  const { name: workshopName, isOpen, todayHours } = useWorkshopBranding();
  const currentUser = useCurrentUser();
  const firstName = currentUser?.name.split(" ")[0] ?? "Admin";
  const isStaff = currentUser?.adminRole === "service_staff";
  const canSeeAppointments = hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, "appointments");
  const canSeeCustomers = hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, "customers");
  const canSeeInvoices = hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, "invoices");
  const today = todayInMelbourne();

  const todaysAppointments = appointments
    .filter((a) => a.appointment_date === today && !["REJECTED", "CANCELLED", "NO_SHOW"].includes(a.status))
    .sort((a, b) => a.slot_start_time.localeCompare(b.slot_start_time));
  const pendingAppointments = appointments.filter((a) => a.status === "PENDING_APPROVAL" || a.status === "RESCHEDULE_REQUESTED");
  const completedAppointments = appointments.filter((a) => a.status === "COMPLETED");
  const vehiclesServiced = new Set(completedAppointments.map((a) => a.vehicle?.registration_number).filter(Boolean)).size;
  const outstandingInvoices = invoices.filter((i) => i.status === "OUTSTANDING" && i.doc_type === "INVOICE");
  const outstandingAmount = outstandingInvoices.reduce((sum, i) => sum + i.amount, 0);
  const revenue = invoices.filter((i) => i.status === "PAID" && i.doc_type === "INVOICE").reduce((sum, i) => sum + i.amount, 0);

  const KPI_VISIBILITY: Record<string, boolean> = {
    "Today's appointments": canSeeAppointments,
    "Pending appointments": canSeeAppointments,
    "Vehicles serviced": canSeeAppointments,
    Customers: canSeeCustomers,
    "Outstanding invoices": canSeeInvoices,
    Revenue: !isStaff
  };
  const kpis = (
    [
      [CalendarDays, "Today's appointments", String(todaysAppointments.length), `${appointments.length} total on record`],
      [Clock3, "Pending appointments", String(pendingAppointments.length), "Needs attention"],
      [Users, "Customers", customerCount.toLocaleString(), "Registered accounts"],
      [CarServiceIcon, "Vehicles serviced", String(vehiclesServiced), "Distinct vehicles completed"],
      [
        FileText,
        "Outstanding invoices",
        isStaff ? String(outstandingInvoices.length) : `$${outstandingAmount.toFixed(2)}`,
        isStaff ? "Unpaid invoices" : `${outstandingInvoices.length} invoices`
      ],
      [WalletCards, "Revenue", `$${revenue.toFixed(2)}`, "From paid invoices"]
    ] as const
  ).filter(([, label]) => KPI_VISIBILITY[label] !== false);

  const revenueComparison = useMemo(() => {
    const todayIso = todayInMelbourne();
    const isoDaysAgo = (n: number) => shiftDate(todayIso, -n);
    const sumWhere = (fromIso: string, toIso: string) =>
      transactions
        .filter((t) => {
          const day = t.created_at.slice(0, 10);
          return day >= fromIso && day <= toIso;
        })
        .reduce((sum, t) => sum + t.amount, 0);

    const thisWeek = sumWhere(isoDaysAgo(6), todayIso);
    const lastWeek = sumWhere(isoDaysAgo(13), isoDaysAgo(7));
    const thisMonth = sumWhere(melbourneStartOfMonth(0), todayIso);
    const lastMonthEnd = shiftDate(melbourneStartOfMonth(0), -1);
    const lastMonth = sumWhere(melbourneStartOfMonth(1), lastMonthEnd);

    return {
      data: [
        { period: "Last Week", revenue: lastWeek },
        { period: "This Week", revenue: thisWeek },
        { period: "Last Month", revenue: lastMonth },
        { period: "This Month", revenue: thisMonth }
      ],
      weeklyGrowth: lastWeek > 0 ? ((thisWeek - lastWeek) / lastWeek) * 100 : null,
      monthlyGrowth: lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : null
    };
  }, [transactions]);

  const [revenueDrilldown, setRevenueDrilldown] = useState<{ open: boolean; tab: "monthly" | "yearly" }>({
    open: false,
    tab: "monthly"
  });

  const monthlyBreakdown = useMemo(() => {
    const [y, m] = today.split("-").map(Number);
    return Array.from({ length: 12 }, (_, i) => {
      const offset = 11 - i;
      const d = new Date(Date.UTC(y, m - 1 - offset, 1));
      const year = d.getUTCFullYear();
      const month = d.getUTCMonth() + 1;
      const key = `${year}-${String(month).padStart(2, "0")}`;
      const amount = transactions.filter((t) => t.created_at.slice(0, 7) === key).reduce((sum, t) => sum + t.amount, 0);
      return { key, label: d.toLocaleDateString("en-AU", { month: "short", year: "2-digit", timeZone: "UTC" }), amount };
    });
  }, [transactions, today]);

  const financialYearBreakdown = useMemo(() => {
    const currentFyStart = financialYearStart(today);
    const rows = [currentFyStart - 2, currentFyStart - 1, currentFyStart].map((startYear) => ({
      startYear,
      label: `FY ${startYear}–${String(startYear + 1).slice(2)}`,
      amount: transactions.filter((t) => financialYearStart(t.created_at) === startYear).reduce((sum, t) => sum + t.amount, 0)
    }));
    return rows.map((row, i) => ({
      ...row,
      growth: i > 0 && rows[i - 1].amount > 0 ? ((row.amount - rows[i - 1].amount) / rows[i - 1].amount) * 100 : null
    }));
  }, [transactions, today]);

  const paymentSplit = useMemo(() => {
    const totals = new Map<string, number>();
    for (const t of transactions) {
      const group = paymentGroup(t.payment_method);
      totals.set(group, (totals.get(group) ?? 0) + t.amount);
    }
    return Array.from(totals.entries())
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const weekDates = Array.from({ length: 7 }, (_, index) => shiftDate(today, -(6 - index)));
  const weekly = weekDates.map((date) => ({
    date,
    confirmed: appointments.filter((a) => a.appointment_date === date && a.status === "CONFIRMED").length,
    completed: appointments.filter((a) => a.appointment_date === date && a.status === "COMPLETED").length
  }));
  const weeklyMax = Math.max(1, ...weekly.map((d) => Math.max(d.confirmed, d.completed)));

  return (
    <AdminShell section="dashboard" title={`Good morning, ${firstName} 👋`}>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-wrap items-end justify-between gap-5"
      >
        <div>
          <p className="text-[15px] leading-7 text-[#5a7064] lg:whitespace-nowrap">
            Stay close to the workshop floor, the schedule, and the numbers that keep {workshopName} moving.
          </p>
          <div className="mt-4 flex items-center gap-3 text-xs font-semibold text-[#7a8a80]">
            <span className={`h-2 w-2 rounded-full ${isOpen ? "bg-[#58bf78]" : "bg-[#b4c0b8]"}`} />{" "}
            {isOpen ? "Workshop open" : "Workshop closed"} <span className="h-1 w-1 rounded-full bg-[#b4c0b8]" /> {todayHours}
          </div>
        </div>
      </motion.div>
      {kpis.length === 0 ? (
        <AdminCard className="flex flex-col items-center gap-2 p-10 text-center">
          <ShieldAlert size={28} className="text-[#ff7000]" />
          <p className="text-base font-bold">No sections assigned yet</p>
          <p className="max-w-sm text-sm text-[#65776c]">
            Your account doesn&apos;t have access to any dashboard section. Ask your admin to grant you some from Staff → Permissions.
          </p>
        </AdminCard>
      ) : (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map(([Icon, label, value, note], index) => {
          const isRevenue = label === "Revenue";
          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              whileHover={{ y: -4 }}
              onClick={isRevenue ? () => setRevenueDrilldown({ open: true, tab: "monthly" }) : undefined}
              onKeyDown={
                isRevenue
                  ? (e) => {
                      if (e.key === "Enter") setRevenueDrilldown({ open: true, tab: "monthly" });
                    }
                  : undefined
              }
              role={isRevenue ? "button" : undefined}
              tabIndex={isRevenue ? 0 : undefined}
              className={`relative overflow-hidden rounded-[20px] border border-[#d8e1d8] bg-[#fffdf7]/85 p-5 shadow-[0_16px_38px_rgba(38,70,53,0.06)] ${isRevenue ? "cursor-pointer transition hover:border-[#ff7000]" : ""}`}
            >
              <div className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-[#d8e8dc] blur-2xl" />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#62766a]">{label}</p>
                  <p className="mt-3 text-[32px] font-black tracking-[-0.04em] text-[#17342b]">{value}</p>
                  <p className="mt-2 text-xs font-bold text-[#ff7000]">{isRevenue ? "View monthly & yearly breakdown" : note}</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(255,112,0,0.12)] text-[#ff7000]">
                  <Icon size={21} />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
      )}
      {canSeeAppointments && (
      <div className="mt-8 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <AdminCard className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">Weekly rhythm</p>
              <h2 className="mt-2 text-xl font-bold">Appointments overview</h2>
            </div>
            <div className="flex gap-4 text-xs font-semibold text-[#708176]">
              <span>
                <i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#ff7000]" />
                Confirmed
              </span>
              <span>
                <i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#478f6a]" />
                Completed
              </span>
            </div>
          </div>
          <div className="mt-8 flex h-56 items-end justify-between gap-3 border-b border-[#dbe5dc] px-2">
            {weekly.map((day, index) => (
              <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-3">
                <div className="flex h-[90%] w-full max-w-12 items-end gap-1">
                  <span style={{ height: `${(day.confirmed / weeklyMax) * 100}%` }} className="w-1/2 rounded-t-lg bg-[#ff7000]" />
                  <span style={{ height: `${(day.completed / weeklyMax) * 100}%` }} className="w-1/2 rounded-t-lg bg-[#4d916c]" />
                </div>
                <span className="text-xs font-bold text-[#7b8b80]">
                  {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-AU", { weekday: "short" })}
                </span>
              </div>
            ))}
          </div>
        </AdminCard>
        <AdminCard className="overflow-hidden">
          <div className="border-b border-[#e2ebe3] px-6 py-5">
            <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">Live floor</p>
            <h2 className="mt-2 text-xl font-bold">Today&apos;s schedule</h2>
          </div>
          <div className="divide-y divide-[#e6ede6]">
            {todaysAppointments.length === 0 ? (
              <p className="px-6 py-6 text-sm text-[#728379]">No appointments booked for today.</p>
            ) : (
              todaysAppointments.slice(0, 3).map((item) => (
                <div key={item.id} className="flex gap-3 px-6 py-4">
                  <span className="w-24 shrink-0 text-xs font-black text-[#ff7000]">{item.slot_label.split(" - ")[0]}</span>
                  <div className="min-w-0 border-l border-[#ff7000] pl-3">
                    <p className="truncate text-sm font-bold">
                      {item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "—"}{" "}
                      <span className="font-normal text-[#76867b]">{item.service?.title ?? "—"}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#728379]">{item.customer?.name ?? "—"}</p>
                    <Status value={item.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>
      )}
      {!isStaff && (
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <AdminCard className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">Revenue</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold">Week &amp; month comparison</h2>
                <button
                  type="button"
                  onClick={() => setRevenueDrilldown({ open: true, tab: "monthly" })}
                  className="inline-flex items-center gap-1 rounded-lg bg-[rgba(255,112,0,0.1)] px-2.5 py-1 text-[11px] font-bold text-[#ff7000] transition hover:bg-[rgba(255,112,0,0.18)]"
                >
                  Full breakdown <ChevronRight size={13} />
                </button>
              </div>
            </div>
            <div className="flex gap-4 text-right text-xs font-semibold text-[#708176]">
              <div>
                <p className="uppercase">Week growth</p>
                <p
                  className={`mt-1 text-sm font-black ${revenueComparison.weeklyGrowth === null ? "text-[#7b8b80]" : revenueComparison.weeklyGrowth >= 0 ? "text-[#318055]" : "text-[#b24f43]"}`}
                >
                  {revenueComparison.weeklyGrowth === null ? "—" : `${revenueComparison.weeklyGrowth >= 0 ? "+" : ""}${revenueComparison.weeklyGrowth.toFixed(1)}%`}
                </p>
              </div>
              <div>
                <p className="uppercase">Month growth</p>
                <p
                  className={`mt-1 text-sm font-black ${revenueComparison.monthlyGrowth === null ? "text-[#7b8b80]" : revenueComparison.monthlyGrowth >= 0 ? "text-[#318055]" : "text-[#b24f43]"}`}
                >
                  {revenueComparison.monthlyGrowth === null ? "—" : `${revenueComparison.monthlyGrowth >= 0 ? "+" : ""}${revenueComparison.monthlyGrowth.toFixed(1)}%`}
                </p>
              </div>
            </div>
          </div>
          <div
            className="mt-6 h-64 cursor-pointer"
            role="button"
            tabIndex={0}
            title="View full revenue breakdown"
            onClick={() => setRevenueDrilldown({ open: true, tab: "monthly" })}
            onKeyDown={(e) => {
              if (e.key === "Enter") setRevenueDrilldown({ open: true, tab: "monthly" });
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueComparison.data} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#e2ebe3" />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: "#7b8b80" }} axisLine={{ stroke: "#dbe5dc" }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#7b8b80" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(value) => [`$${Number(value).toFixed(2)}`, "Revenue"]}
                  cursor={{ fill: "rgba(255,112,0,0.06)" }}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {revenueComparison.data.map((entry) => (
                    <Cell key={entry.period} fill={entry.period.startsWith("This") ? "#ff7000" : "#c7d3c9"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
        <AdminCard className="p-6">
          <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">Payment methods</p>
          <h2 className="mt-2 text-xl font-bold">Cash vs Card/EFTPOS</h2>
          {paymentSplit.length === 0 ? (
            <p className="mt-8 text-sm text-[#728379]">No transactions recorded yet.</p>
          ) : (
            <div className="mt-2 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentSplit} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {paymentSplit.map((entry) => (
                      <Cell key={entry.name} fill={PAYMENT_COLORS[entry.name] ?? "#8a968f"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: "#708176" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </AdminCard>
      </div>
      )}
      {canSeeAppointments && <AdminTable appointments={appointments} />}
      {!isStaff && (
        <RevenueDrilldownModal
          open={revenueDrilldown.open}
          tab={revenueDrilldown.tab}
          onTabChange={(tab) => setRevenueDrilldown((prev) => ({ ...prev, tab }))}
          onClose={() => setRevenueDrilldown((prev) => ({ ...prev, open: false }))}
          monthly={monthlyBreakdown}
          financialYears={financialYearBreakdown}
        />
      )}
    </AdminShell>
  );
}
function CarServiceIcon(props: { size?: number }) {
  return <Wrench {...props} />;
}
function RevenueDrilldownModal({
  open,
  tab,
  onTabChange,
  onClose,
  monthly,
  financialYears
}: {
  open: boolean;
  tab: "monthly" | "yearly";
  onTabChange: (tab: "monthly" | "yearly") => void;
  onClose: () => void;
  monthly: { key: string; label: string; amount: number }[];
  financialYears: { startYear: number; label: string; amount: number; growth: number | null }[];
}) {
  const monthlyTotal = monthly.reduce((sum, m) => sum + m.amount, 0);
  const latestFyStart = financialYears[financialYears.length - 1]?.startYear;

  return (
    <Modal open={open} onClose={onClose} title="Revenue breakdown" maxWidth="max-w-3xl">
      <div className="flex gap-2">
        {(["monthly", "yearly"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onTabChange(t)}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              tab === t ? "bg-[#193b2e] text-[var(--gold)]" : "bg-[#f1f5f1] text-[#62766b] hover:bg-[rgba(255,112,0,0.1)]"
            }`}
          >
            {t === "monthly" ? "Month-wise" : "Year-wise / FY"}
          </button>
        ))}
      </div>

      {tab === "monthly" ? (
        <div className="mt-6">
          <p className="text-xs font-semibold text-[#708176]">Last 12 months &middot; total ${monthlyTotal.toFixed(2)}</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#e2ebe3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#7b8b80" }} axisLine={{ stroke: "#dbe5dc" }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#7b8b80" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(value) => [`$${Number(value).toFixed(2)}`, "Revenue"]} cursor={{ fill: "rgba(255,112,0,0.06)" }} />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={32} fill="#ff7000" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 max-h-56 overflow-y-auto rounded-xl border border-[#e2ebe3]">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[#f7faf6] text-xs font-black tracking-[0.1em] text-[#7d8c82] uppercase">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6ede6]">
                {[...monthly].reverse().map((m) => (
                  <tr key={m.key}>
                    <td className="px-4 py-3 font-semibold text-[#17342b]">{m.label}</td>
                    <td className="px-4 py-3 font-bold text-[#ff7000]">${m.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-xs font-semibold text-[#708176]">Australian financial year (Jul&ndash;Jun) &middot; last 3 years</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialYears} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#e2ebe3" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#7b8b80" }} axisLine={{ stroke: "#dbe5dc" }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#7b8b80" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(value) => [`$${Number(value).toFixed(2)}`, "Revenue"]} cursor={{ fill: "rgba(255,112,0,0.06)" }} />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {financialYears.map((entry) => (
                    <Cell key={entry.label} fill={entry.startYear === latestFyStart ? "#ff7000" : "#c7d3c9"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {financialYears.map((fy) => (
              <div key={fy.label} className="rounded-xl border border-[#e2ebe3] p-4">
                <p className="text-xs font-black tracking-[0.1em] text-[#7d8c82] uppercase">{fy.label}</p>
                <p className="mt-2 text-lg font-black text-[#17342b]">${fy.amount.toFixed(2)}</p>
                <p
                  className={`mt-1 text-xs font-bold ${fy.growth === null ? "text-[#7b8b80]" : fy.growth >= 0 ? "text-[#318055]" : "text-[#b24f43]"}`}
                >
                  {fy.growth === null ? "—" : `${fy.growth >= 0 ? "+" : ""}${fy.growth.toFixed(1)}% vs prior FY`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
function AdminTable({ appointments }: { appointments: AdminAppointmentRecord[] }) {
  const recent = appointments.slice(0, 8);
  return (
    <AdminCard className="mt-6 overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#e2ebe3] px-6 py-5">
        <div>
          <p className="text-[11px] font-black tracking-[0.2em] text-[#ff7000] uppercase">Operational queue</p>
          <h2 className="mt-2 text-xl font-bold">Recent appointments</h2>
        </div>
        <Link href="/admin/appointments" className="text-sm font-bold text-[#ff7000]">
          View all <ChevronRight size={15} className="inline" />
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left">
          <thead className="bg-[#f7faf6] text-xs font-black tracking-[0.1em] text-[#7d8c82] uppercase">
            <tr>
              <th className="px-6 py-4">Customer</th>
              <th className="px-4 py-4">Vehicle</th>
              <th className="px-4 py-4">Service</th>
              <th className="px-4 py-4">Time</th>
              <th className="px-4 py-4">Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5ece5]">
            {recent.map((item) => (
              <tr key={item.id} className="hover:bg-[#fbfcf9]">
                <td className="px-6 py-4 text-sm font-bold">{item.customer?.name ?? "—"}</td>
                <td className="px-4 py-4 text-sm text-[#64766b]">{item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "—"}</td>
                <td className="px-4 py-4 text-sm text-[#64766b]">{item.service?.title ?? "—"}</td>
                <td className="px-4 py-4 text-sm text-[#64766b]">
                  {formatDate(item.appointment_date)}, {item.slot_label}
                </td>
                <td className="px-4 py-4">
                  <Status value={item.status} />
                </td>
                <td className="px-6 py-4">{rowActions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}

export function AdminSection({
  section,
  accessDenied,
  staffAccounts,
  services,
  initialDate,
  slots,
  offers,
  appointments,
  quickBookings,
  messages,
  subscribers,
  invoices,
  uninvoicedAppointments,
  serviceOptions,
  transactions,
  customers,
  reviews,
  vehicles,
  notifications,
  workshopProfile,
  workingHours,
  notificationSettings,
  notificationInAppSettings,
  adminNotificationSettings,
  appointmentSettings,
  slotDefs
}: {
  section: string;
  accessDenied?: boolean;
  staffAccounts?: StaffAccountRecord[];
  services?: AdminServiceRecord[];
  initialDate?: string;
  slots?: AdminSlotStatus[];
  offers?: AdminOfferRecord[];
  appointments?: AdminAppointmentRecord[];
  quickBookings?: QuickBookingRecord[];
  messages?: ContactMessageRecord[];
  subscribers?: NewsletterSubscriberRecord[];
  invoices?: InvoiceRecord[];
  uninvoicedAppointments?: UninvoicedAppointment[];
  serviceOptions?: ServiceOption[];
  transactions?: TransactionRecord[];
  customers?: CustomerRecord[];
  reviews?: ReviewRecord[];
  vehicles?: AdminVehicleRecord[];
  notifications?: NotificationRecord[];
  workshopProfile?: WorkshopProfile;
  workingHours?: WorkingHoursRow[];
  notificationSettings?: NotificationSettings;
  notificationInAppSettings?: NotificationSettings;
  adminNotificationSettings?: AdminNotificationSettings;
  appointmentSettings?: AppointmentSettings;
  slotDefs?: SlotDef[];
}) {
  const { name: workshopName } = useWorkshopBranding();
  const titles: Record<string, [string, string, string]> = {
    appointments: ["Appointments", "Manage your workshop schedule", "Appointments"],
    "quick-bookings": ["Quick Bookings", "Follow up on home-page and quick enquiry leads", "Quick Bookings"],
    calendar: ["Calendar & slots", "Keep bays and booking capacity under control", "Calendar"],
    customers: ["Customers", "Relationships, vehicles, and service history", "Customers"],
    vehicles: ["Vehicles", `Every vehicle currently cared for by ${workshopName}`, "Vehicles"],
    services: ["Services", "Individual workshop services and pricing", "Services"],
    invoices: ["Invoices", "In-person payment records and outstanding balances", "Invoices"],
    transactions: ["Transactions", "Cash, EFTPOS, and workshop payment activity", "Transactions"],
    reviews: ["Reviews", "Moderate feedback and protect the service standard", "Reviews"],
    offers: ["Offers", "Create useful promotions for the drivers you serve", "Offers"],
    messages: ["Messages", "Enquiries submitted through the Contact page", "Messages"],
    newsletter: ["Newsletter", "Everyone subscribed via the footer signup", "Newsletter"],
    notifications: ["Notifications", "Manage customer messages across every channel", "Notifications"],
    settings: ["Settings", "Workshop profile, hours, and operational preferences", "Settings"],
    staff: ["Staff", "Staff accounts and which sections each one can open", "Staff"],
    help: ["Help Guide", "How every admin and customer feature works, and which emails go out when", "Help"]
  };
  const [title, description, navTitle] = titles[section] || titles.appointments;

  if (accessDenied) {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <AdminCard className="flex flex-col items-center gap-3 p-12 text-center">
          <ShieldAlert size={32} className="text-[#b24f43]" />
          <p className="text-base font-bold">Access denied</p>
          <p className="max-w-sm text-sm text-[#65776c]">
            Your account doesn&apos;t have permission to view this section. Ask your admin if you need access.
          </p>
        </AdminCard>
      </AdminShell>
    );
  }

  if (section === "staff") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <StaffManager title={title} description={description} navTitle={navTitle} staffAccounts={staffAccounts ?? []} />
      </AdminShell>
    );
  }

  if (section === "services") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <ServicesManager title={title} description={description} navTitle={navTitle} services={services ?? []} />
      </AdminShell>
    );
  }

  if (section === "quick-bookings") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <QuickBookingsManager
          title={title}
          description={description}
          navTitle={navTitle}
          quickBookings={quickBookings ?? []}
          serviceOptions={serviceOptions ?? []}
        />
      </AdminShell>
    );
  }

  if (section === "messages") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <MessagesManager title={title} description={description} navTitle={navTitle} messages={messages ?? []} />
      </AdminShell>
    );
  }

  if (section === "newsletter") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <NewsletterManager title={title} description={description} navTitle={navTitle} subscribers={subscribers ?? []} />
      </AdminShell>
    );
  }

  if (section === "calendar") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <CalendarManager
          title={title}
          description={description}
          navTitle={navTitle}
          initialDate={initialDate ?? todayInMelbourne()}
          initialSlots={slots ?? []}
          serviceOptions={serviceOptions ?? []}
        />
      </AdminShell>
    );
  }

  if (section === "offers") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <OffersManager title={title} description={description} navTitle={navTitle} offers={offers ?? []} />
      </AdminShell>
    );
  }

  if (section === "appointments") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <AppointmentsManager title={title} description={description} navTitle={navTitle} appointments={appointments ?? []} />
      </AdminShell>
    );
  }

  if (section === "invoices") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <InvoicesManager
          title={title}
          description={description}
          navTitle={navTitle}
          invoices={invoices ?? []}
          uninvoicedAppointments={uninvoicedAppointments ?? []}
          serviceOptions={serviceOptions ?? []}
        />
      </AdminShell>
    );
  }

  if (section === "transactions") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <TransactionsManager title={title} description={description} navTitle={navTitle} transactions={transactions ?? []} />
      </AdminShell>
    );
  }

  if (section === "customers") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <CustomersManager title={title} description={description} navTitle={navTitle} customers={customers ?? []} />
      </AdminShell>
    );
  }

  if (section === "reviews") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <ReviewsManager title={title} description={description} navTitle={navTitle} reviews={reviews ?? []} />
      </AdminShell>
    );
  }

  if (section === "help") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <HelpGuideManager title={title} description={description} navTitle={navTitle} />
      </AdminShell>
    );
  }

  if (section === "settings") {
    return (
      <AdminShell section={section} title={title} eyebrow={navTitle}>
        <SettingsManager
          title={title}
          description={description}
          navTitle={navTitle}
          workshopProfile={workshopProfile!}
          workingHours={workingHours ?? []}
          notificationSettings={notificationSettings!}
          notificationInAppSettings={notificationInAppSettings!}
          adminNotificationSettings={adminNotificationSettings!}
          appointmentSettings={appointmentSettings!}
          slotDefs={slotDefs ?? []}
        />
      </AdminShell>
    );
  }

  return (
    <AdminShell section={section} title={title} eyebrow={navTitle}>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>
      {section === "vehicles" ? <VehiclesModule vehicles={vehicles ?? []} /> : <NotificationsModule notifications={notifications ?? []} />}
    </AdminShell>
  );
}
const VEHICLES_PAGE_SIZE = 10;

function VehiclesModule({ vehicles }: { vehicles: AdminVehicleRecord[] }) {
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(VEHICLES_PAGE_SIZE);

  if (vehicles.length === 0)
    return (
      <AdminCard className="flex flex-col items-center gap-3 p-12 text-center">
        <Wrench size={32} className="text-[#ff7000]" />
        <p className="text-base font-bold">No vehicles yet</p>
        <p className="max-w-sm text-sm text-[#65776c]">Vehicles customers add to their garage will show up here.</p>
      </AdminCard>
    );

  const q = search.trim().toLowerCase();
  const filtered = vehicles.filter(
    (v) =>
      q === "" ||
      `${v.make} ${v.model}`.toLowerCase().includes(q) ||
      v.registration_number.toLowerCase().includes(q) ||
      (v.owner?.name ?? "").toLowerCase().includes(q) ||
      (v.owner?.phone ?? "").toLowerCase().includes(q)
  );
  const shown = filtered.slice(0, visible);

  return (
    <>
      <div className="mb-6">
        <input
          placeholder="Search by make, model, rego, owner name or phone"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisible(VEHICLES_PAGE_SIZE);
          }}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

      {shown.length === 0 ? (
        <AdminCard className="p-10 text-center text-sm text-[#65776c]">No vehicles match &ldquo;{search.trim()}&rdquo;.</AdminCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          {shown.map((vehicle) => (
        <AdminCard key={vehicle.id} className="group overflow-hidden">
          <div className="relative h-52 bg-[#e4eee9]">
            {vehicle.imageUrl ? (
              <Image
                src={vehicle.imageUrl}
                alt={`${vehicle.make} ${vehicle.model}`}
                fill
                sizes="33vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[#8fae9d]">
                <CarFront size={40} />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#10251b]/90 to-transparent" />
            <div className="absolute bottom-5 left-5 text-white">
              <p className="text-xs font-bold tracking-[0.16em] text-[var(--gold)] uppercase">
                {vehicle.year ?? "—"} · {vehicle.fuel_type}
              </p>
              <h3 className="mt-1 text-2xl font-bold">
                {vehicle.make} {vehicle.model}
              </h3>
              <p className="mt-1 text-sm text-white/75">{vehicle.registration_number}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 p-5 text-sm">
            <div>
              <span className="text-xs text-[#819086]">Owner</span>
              <p className="mt-1 font-bold">{vehicle.owner?.name ?? "—"}</p>
            </div>
            <div>
              <span className="text-xs text-[#819086]">Odometer</span>
              <p className="mt-1 font-bold">{vehicle.odometer_reading != null ? `${vehicle.odometer_reading.toLocaleString()} km` : "—"}</p>
            </div>
            <div>
              <span className="text-xs text-[#819086]">Last service</span>
              <p className="mt-1 font-bold">{vehicle.lastServiceDate ? formatDate(vehicle.lastServiceDate) : "No completed service yet"}</p>
            </div>
            <div>
              <span className="text-xs text-[#819086]">Owner phone</span>
              <p className="mt-1 font-bold">{vehicle.owner?.phone ?? "—"}</p>
            </div>
          </div>
        </AdminCard>
          ))}
        </div>
      )}

      {visible < filtered.length && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + VEHICLES_PAGE_SIZE)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-5 text-sm font-bold text-[#385549] transition hover:border-[#ff7000]"
          >
            Load more ({filtered.length - visible} more)
          </button>
        </div>
      )}
    </>
  );
}
function NotificationsModule({ notifications }: { notifications: NotificationRecord[] }) {
  const currentUser = useCurrentUser();
  const canCreate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "notifications", "create");

  const [state, formAction, pending] = useActionState<SendNotificationFormState, FormData>(sendNotificationToAllCustomers, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
    event.currentTarget.reset();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(320px,0.8fr)_minmax(360px,1.2fr)]">
      {canCreate && (
        <AdminCard className="min-w-0 p-6">
          <h3 className="text-xl font-bold">Create notification</h3>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {state?.success ? (
              <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
                Sent to {state.recipientCount} customer{state.recipientCount === 1 ? "" : "s"}.
              </p>
            ) : null}
            {state?.error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
            ) : null}
            <input
              name="title"
              required
              placeholder="Notification title"
              className="w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm"
            />
            <textarea
              name="message"
              required
              placeholder="Message for customers"
              className="min-h-32 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm"
            />
            <p className="text-xs text-[#819086]">Delivered in-app to every customer account.</p>
            <button type="submit" disabled={pending} className="w-full rounded-xl bg-[#ff7000] py-3 text-sm font-black disabled:opacity-60">
              {pending ? "Sending..." : "Send to all customers"}
            </button>
          </form>
        </AdminCard>
      )}
      <AdminCard className="min-w-0 p-6">
        <h3 className="text-xl font-bold">Recent notifications</h3>
        <div className="mt-5 max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {notifications.length === 0 ? (
            <p className="text-sm text-[#65776c]">No notifications yet.</p>
          ) : (
            notifications.slice(0, 10).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl bg-[#f7faf6] p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-bold">{item.title}</p>
                  <p className="mt-1 truncate text-xs text-[#728077]">{item.message}</p>
                </div>
                <span className={`shrink-0 text-xs font-bold ${item.is_read ? "text-[#718177]" : "text-[#318055]"}`}>
                  {item.is_read ? "Read" : "New"}
                </span>
              </div>
            ))
          )}
        </div>
      </AdminCard>
    </div>
  );
}
