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
  FileText,
  Gauge,
  Plus,
  ShieldCheck,
  WalletCards,
  Wrench
} from "lucide-react";
import { PortalCard, PortalSectionHeading, PortalShell } from "@/components/customer/portal-shell";
import type { VehicleRecord } from "@/lib/vehicles/dal";
import type { CustomerAppointmentRecord } from "@/lib/appointments/dal";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { useBookingModal } from "@/components/providers/booking-modal-context";

const UPCOMING_STATUSES = ["PENDING_APPROVAL", "CONFIRMED", "IN_PROGRESS", "RESCHEDULE_REQUESTED"];

function prettyStatus(status: string) {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export function PortalDashboard({
  vehicles,
  appointments,
  invoices
}: {
  vehicles: VehicleRecord[];
  appointments: CustomerAppointmentRecord[];
  invoices: InvoiceRecord[];
}) {
  const currentUser = useCurrentUser();
  const firstName = currentUser?.name.split(" ")[0] ?? "";
  const bookingModal = useBookingModal();

  const upcomingAppointments = appointments
    .filter((a) => UPCOMING_STATUSES.includes(a.status))
    .sort((a, b) => a.appointment_date.localeCompare(b.appointment_date));
  const completedAppointments = appointments.filter((a) => a.status === "COMPLETED");
  const totalSpent = invoices.filter((i) => i.status === "PAID").reduce((sum, i) => sum + i.amount, 0);

  const stats = [
    { label: "Upcoming appointments", value: String(upcomingAppointments.length), icon: CalendarDays, tone: "gold", href: "/account/appointments" },
    { label: "Completed services", value: String(completedAppointments.length), icon: CheckCircle2, tone: "green", href: "/account/appointments?tab=completed" },
    { label: "Total spent", value: `$${totalSpent.toFixed(2)}`, icon: WalletCards, tone: "cream", href: "/account/invoices" },
    { label: "Saved vehicles", value: String(vehicles.length), icon: CarFront, tone: "blue", href: "/account/vehicles" }
  ];

  return (
    <PortalShell activeSection="dashboard" title={`Welcome back, ${firstName} 👋`} eyebrow="Your customer portal">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"
      >
        <div>
          <p className="text-[15px] text-[#52645c]">Everything you need to keep your vehicles moving with confidence.</p>
          <div className="mt-4 flex flex-col gap-1.5 text-xs font-semibold text-[#738179] sm:flex-row sm:items-center sm:gap-3">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff7000]" /> Member since {currentUser?.memberSince}
            </span>
            <span className="flex items-center gap-2">
              <span className="invisible h-2 w-2 shrink-0 rounded-full bg-[#a8b4ad] sm:visible sm:h-1 sm:w-1" /> {currentUser?.email}
            </span>
          </div>
        </div>
        <button
          onClick={() => bookingModal.open()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-5 text-sm font-black text-[#173329] shadow-[0_14px_30px_rgba(204,151,31,0.2)] transition hover:-translate-y-1 hover:bg-[#e05e00]"
        >
          <CalendarDays size={18} /> Book a service
        </button>
      </motion.div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone, href }, index) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.07, duration: 0.5 }}
            whileHover={{ y: -5 }}
          >
          <Link
            href={href}
            className="relative block h-full overflow-hidden rounded-[22px] border border-[rgba(28,75,59,0.12)] bg-white/75 p-5 shadow-[0_16px_45px_rgba(38,70,53,0.07)] transition hover:border-[rgba(255,112,0,0.4)]"
          >
            <div
              className={`absolute top-0 right-0 h-24 w-24 rounded-full blur-2xl ${tone === "gold" ? "bg-[rgba(255,112,0,0.15)]/20" : tone === "green" ? "bg-[#4fb282]/16" : tone === "blue" ? "bg-[#87a8c7]/17" : "bg-[rgba(255,112,0,0.15)]/20"}`}
            />
            <div className="relative flex items-start justify-between">
              <div>
                <p className="max-w-[145px] text-[13px] leading-5 font-semibold text-[#65756c]">{label}</p>
                <p className="mt-3 text-[30px] font-black tracking-[-0.04em] text-[#193229]">{value}</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(255,112,0,0.12)] text-[#ff7000]">
                <Icon size={21} />
              </span>
            </div>
            <p className="relative mt-4 text-xs font-bold text-[#ff7000]">
              View details <ArrowUpRight size={13} className="ml-1 inline" />
            </p>
          </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <PortalCard className="overflow-hidden">
          <PortalSectionHeading
            compact
            eyebrow="Next in your schedule"
            title="Upcoming appointments"
            action={
              <Link href="/account/appointments" className="text-xs font-bold text-[#ff7000] hover:text-[#193229]">
                View all <ChevronRight size={14} className="inline" />
              </Link>
            }
          />
          {upcomingAppointments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#65756c]">
              No upcoming appointments.{" "}
              <button onClick={() => bookingModal.open()} className="font-bold text-[#ff7000]">
                Book a service
              </button>
            </p>
          ) : (
            <div className="divide-y divide-[#e4ebe5]">
              {upcomingAppointments.slice(0, 2).map((item) => (
                <div key={item.id} className="flex flex-col gap-4 px-6 pb-6 last:pb-6 sm:flex-row">
                  <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-[#e4eee9] sm:h-24 sm:w-32">
                    {item.service?.imageUrl ? (
                      <Image
                        src={item.service.imageUrl}
                        alt={item.service.title}
                        fill
                        sizes="(min-width: 640px) 128px, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#8fae9d]">
                        <Wrench size={24} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[17px] font-bold text-[#193229]">{item.service?.title ?? "Service"}</h3>
                      <span className="rounded-full bg-[rgba(255,112,0,0.1)] px-3 py-1 text-[11px] font-bold text-[#ff7000]">
                        {prettyStatus(item.status)}
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] text-[#52645c]">
                      {item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "—"} <span className="px-1 text-[#ff7000]">-</span>{" "}
                      {item.vehicle?.registration_number ?? "—"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-[#75837b]">
                      <span>
                        <CalendarDays size={14} className="mr-1 inline text-[#ff7000]" />
                        {formatDate(item.appointment_date)}
                      </span>
                      <span>
                        <Gauge size={14} className="mr-1 inline text-[#ff7000]" />
                        {item.slot_label}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <Link
                      href={`/account/appointments?focus=${item.id}`}
                      className="rounded-xl border border-[#d9e2dc] px-3 py-2 text-xs font-bold text-[#385549] hover:border-[rgba(255,112,0,0.5)]"
                    >
                      Details
                    </Link>
                    {item.status === "CONFIRMED" && (
                      <Link
                        href={`/account/appointments?focus=${item.id}&action=reschedule`}
                        className="rounded-xl bg-[#edf3ee] px-3 py-2 text-xs font-bold text-[#385549] hover:bg-[rgba(255,112,0,0.12)]"
                      >
                        Reschedule
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </PortalCard>
        <PortalCard className="overflow-hidden">
          <PortalSectionHeading
            compact
            eyebrow="Latest activity"
            title="Recent invoices"
            action={
              <Link href="/account/invoices" className="text-xs font-bold text-[#ff7000]">
                View all <ChevronRight size={14} className="inline" />
              </Link>
            }
          />
          {invoices.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#65756c]">No invoices yet.</p>
          ) : (
            <div className="divide-y divide-[#e4ebe5]">
              {invoices.slice(0, 4).map((invoice) => (
                <div key={invoice.id} className="flex items-center gap-3 px-6 py-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(255,112,0,0.08)] text-[#ff7000]">
                    <FileText size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#193229]">INV-{invoice.invoice_no}</p>
                    <p className="mt-1 truncate text-xs text-[#728077]">
                      {invoice.items[0]?.title ?? invoice.service?.title ?? "—"} · {formatTimestamp(invoice.created_at)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black text-[#193229]">${invoice.amount.toFixed(2)}</p>
                    <p className={`mt-1 text-[11px] font-bold ${invoice.status === "PAID" ? "text-[#34885a]" : "text-[#ff7000]"}`}>
                      {invoice.status === "PAID" ? "Paid" : "Outstanding"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PortalCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <PortalCard className="overflow-hidden">
          <PortalSectionHeading
            compact
            eyebrow="Your garage"
            title="My vehicles"
            action={
              <Link href="/account/vehicles" className="text-xs font-bold text-[#ff7000]">
                Manage <ChevronRight size={14} className="inline" />
              </Link>
            }
          />
          {vehicles.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 pt-2 pb-8 text-center">
              <CarFront size={28} className="text-[#ff7000]" />
              <p className="text-sm font-bold text-[#193229]">No vehicles yet</p>
              <Link href="/account/vehicles" className="inline-flex items-center gap-1 text-xs font-bold text-[#ff7000]">
                <Plus size={14} /> Add your first vehicle
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 px-6 pb-6 sm:grid-cols-2 xl:grid-cols-1">
              {vehicles.map((vehicle) => (
                <div key={vehicle.id} className="flex items-center gap-4 rounded-2xl border border-[#e0e9e1] bg-[#f8faf7] p-3">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#e4eee9]">
                    {vehicle.imageUrl ? (
                      <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="96px" className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#8fae9d]">
                        <CarFront size={22} />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[16px] font-bold">
                        {vehicle.make} {vehicle.model}
                      </h3>
                      {vehicle.is_primary && (
                        <span className="rounded-full bg-[rgba(255,112,0,0.1)] px-2 py-1 text-[10px] font-bold text-[#ff7000]">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#68776e]">
                      {vehicle.year ?? "—"} · {vehicle.registration_number}
                    </p>
                    <p className="mt-1 text-xs text-[#68776e]">
                      {vehicle.odometer_reading != null ? `${vehicle.odometer_reading.toLocaleString()} km` : "—"} · {vehicle.fuel_type}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PortalCard>
        <PortalCard className="overflow-hidden">
          <PortalSectionHeading
            compact
            eyebrow="Care record"
            title="Service history"
            action={
              <Link href="/account/appointments" className="text-xs font-bold text-[#ff7000]">
                View history <ChevronRight size={14} className="inline" />
              </Link>
            }
          />
          {completedAppointments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#65756c]">No completed services yet.</p>
          ) : (
            <div className="grid gap-3 px-6 pb-6 sm:grid-cols-3">
              {completedAppointments.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-2xl border border-[#e0e9e1] bg-[#f8faf7] p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3f2e6] text-[#39865a]">
                    <Wrench size={17} />
                  </span>
                  <h3 className="mt-4 text-[15px] font-bold">{item.service?.title ?? "Service"}</h3>
                  <p className="mt-1 text-xs text-[#75837b]">{item.vehicle ? `${item.vehicle.make} ${item.vehicle.model}` : "—"}</p>
                  <p className="mt-4 text-xs font-bold text-[#ff7000]">{formatDate(item.appointment_date)}</p>
                </div>
              ))}
            </div>
          )}
        </PortalCard>
      </div>
    </PortalShell>
  );
}
