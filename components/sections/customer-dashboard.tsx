"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Download,
  FileText,
  Gauge,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreVertical,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  UserRound,
  WalletCards,
  Wrench,
  X
} from "lucide-react";
import { useState } from "react";
import type { ComponentType } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";

type DashboardIcon = ComponentType<{ size?: number; className?: string }>;

const appointments = [
  {
    title: "Major Service",
    vehicle: "BMW X5 2022",
    registration: "ABC-123",
    date: "24 May 2025, Saturday",
    time: "10:00 AM",
    image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=500&q=82",
    status: "Confirmed"
  },
  {
    title: "Brake Inspection",
    vehicle: "Toyota Camry 2020",
    registration: "XYZ-789",
    date: "31 May 2025, Saturday",
    time: "11:30 AM",
    image: "https://images.unsplash.com/photo-1537462715879-360eeb61a0ad?auto=format&fit=crop&w=500&q=82",
    status: "Confirmed"
  }
];

const invoices = [
  ["INV-2025-0142", "24 May 2025", "$249.00", "Paid"],
  ["INV-2025-0105", "10 May 2025", "$99.00", "Paid"],
  ["INV-2025-0088", "25 Apr 2025", "$149.00", "Paid"],
  ["INV-2025-0067", "15 Apr 2025", "$120.00", "Pending"]
];

const vehicles = [
  {
    name: "BMW X5",
    details: "2022  -  ABC-123",
    mileage: "35,000 km",
    image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=240&q=80",
    primary: true
  },
  {
    name: "Toyota Camry",
    details: "2020  -  XYZ-789",
    mileage: "42,500 km",
    image: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=240&q=80",
    primary: false
  }
];

const history = [
  ["Major Service", "BMW X5 2022", "24 Apr 2025", "$249.00"],
  ["AC Regas & Service", "Toyota Camry 2020", "15 Apr 2025", "$120.00"],
  ["Brake Repair", "BMW X5 2022", "02 Apr 2025", "$180.00"]
];

const metricCards: { icon: DashboardIcon; label: string; value: string; action: string; bg: string; color: string }[] = [
  { icon: CalendarDays, label: "Upcoming Appointment", value: "2", action: "View details â†’", bg: "#eef4ff", color: "#2878ff" },
  { icon: ShieldCheck, label: "Completed Services", value: "12", action: "View history â†’", bg: "#eefaf1", color: "#31a254" },
  { icon: WalletCards, label: "Total Spent", value: "$1,245.00", action: "View invoices â†’", bg: "#f5efff", color: "#8549e8" },
  { icon: CarFront, label: "Saved Vehicles", value: "2", action: "Manage vehicles â†’", bg: "#fff5e8", color: "#ee8318" }
];

const quickActions: { icon: DashboardIcon; title: string; text: string; href: string }[] = [
  { icon: CalendarDays, title: "Book a Service", text: "Schedule your next appointment", href: "/book" },
  { icon: FileText, title: "Service History", text: "View all your past services", href: "/contact" },
  { icon: CreditCard, title: "Make a Payment", text: "Pay your invoices securely", href: "/contact" },
  { icon: Star, title: "Write a Review", text: "Share your experience with us", href: "/contact" },
  { icon: Headphones, title: "Contact Support", text: "We&apos;re here to help you any time", href: "/contact" }
];

export type AccountSection = "dashboard" | "appointments" | "vehicles" | "invoices" | "reviews" | "offers" | "notifications" | "profile";

const navItems: { icon: DashboardIcon; label: string; section?: AccountSection; href: string }[] = [
  { icon: LayoutDashboard, label: "Dashboard", section: "dashboard", href: "/account" },
  { icon: CalendarDays, label: "My Appointments", section: "appointments", href: "/account/appointments" },
  { icon: CarFront, label: "My Vehicles", section: "vehicles", href: "/account/vehicles" },
  { icon: FileText, label: "Invoices & Payments", section: "invoices", href: "/account/invoices" },
  { icon: Star, label: "My Reviews", section: "reviews", href: "/account/reviews" },
  { icon: Star, label: "Offers", section: "offers", href: "/account/offers" },
  { icon: Bell, label: "Notifications", section: "notifications", href: "/account/notifications" },
  { icon: UserRound, label: "My Profile", section: "profile", href: "/account/profile" },
  { icon: Settings, label: "Settings", href: "/account/profile" },
  { icon: CircleHelp, label: "Help & Support", href: "/contact" }
];

function SectionHeading({ title, action = "View All" }: { title: string; action?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e8edf1] px-5 py-4">
      <h2 className="text-sm font-bold text-[#182532]">{title}</h2>
      <button className="text-[10px] font-bold text-[#d99500] transition hover:text-[#182532]">{action}</button>
    </div>
  );
}

export function CustomerDashboard({ activeSection = "dashboard" }: { activeSection?: AccountSection }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <main className="min-h-screen bg-[#f5f7f9] text-[#182532]">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[250px] -translate-x-full flex-col bg-[#07141d] text-white shadow-2xl transition-transform duration-300 lg:relative lg:translate-x-0 lg:shadow-none ${sidebarOpen ? "translate-x-0" : ""}`}
        >
          <div className="flex h-[106px] items-center border-b border-white/10 px-7">
            <BrandLogo compact />
            <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden" aria-label="Close menu">
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 px-3 py-5">
            {navItems.map(({ icon: Icon, label, section, href }) => (
              <Link
                key={label}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`group flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-[12px] font-medium transition ${section === activeSection ? "bg-white/10 text-[#e7aa17]" : "text-white/78 hover:bg-white/8 hover:text-white"}`}
              >
                <Icon size={16} className={section === activeSection ? "text-[#e7aa17]" : "text-white/66"} />
                <span>{label}</span>
                {label === "Notifications" && (
                  <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[#9b6800] px-1 text-[9px] text-white">
                    3
                  </span>
                )}
              </Link>
            ))}
            <Link
              href="/"
              className="group flex items-center gap-3 rounded-md px-3 py-3 text-[12px] font-medium text-white/78 transition hover:bg-white/8 hover:text-white"
            >
              <LogOut size={16} className="text-white/66" /> Logout
            </Link>
          </nav>

          <div className="space-y-4 p-3">
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#a87400]/20 text-[#efb92e]">
                  <Headphones size={16} />
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-white">Need Help?</p>
                  <p className="mt-1 text-[10px] text-white/52">We&apos;re here for you</p>
                  <p className="mt-2 text-[11px] font-bold text-[#e9ad19]">8968369582</p>
                </div>
              </div>
              <Link
                href="/contact"
                className="mt-3 block rounded border border-white/20 py-2 text-center text-[10px] font-semibold hover:bg-white/10"
              >
                Contact Us
              </Link>
            </div>
            <div className="relative min-h-[148px] overflow-hidden rounded-lg">
              <Image
                src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=500&q=82"
                alt="AUS PUNJAB MOTOR service advisor helping a customer"
                fill
                sizes="250px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07141d] via-[#07141d]/72 to-transparent" />
              <div className="relative flex h-full flex-col justify-end p-3">
                <p className="text-[11px] font-bold text-white">Need immediate assistance?</p>
                <p className="mt-1 text-[10px] leading-4 text-white/70">Call us or book your service online.</p>
                <Link href="/book" className="mt-3 w-fit rounded bg-[#f2b400] px-3 py-2 text-[10px] font-bold text-[#07141d]">
                  Book a Service
                </Link>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="relative min-h-[106px] overflow-hidden bg-[#07141d] text-white">
            <Image
              src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=80"
              alt="Premium vehicle in the AUS PUNJAB MOTOR workshop"
              fill
              sizes="calc(100vw - 250px)"
              className="object-cover object-center opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#07141d] via-[#07141d]/90 to-[#07141d]/20" />
            <div className="relative flex min-h-[106px] items-center gap-4 px-5 py-5 sm:px-8 lg:px-10">
              <button onClick={() => setSidebarOpen(true)} className="rounded border border-white/15 p-2 lg:hidden" aria-label="Open menu">
                <Menu size={18} />
              </button>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#e3a719] bg-[#d9e3ea] text-sm font-bold text-[#183044]">
                MS
              </div>
              <div>
                <p className="text-[11px] text-white/68">Welcome back,</p>
                <h1 className="mt-1 text-base font-bold">
                  Manpreet Singh <span className="text-[#f0ba23]">ðŸ‘‹</span>
                </h1>
                <p className="mt-1 text-[10px] text-white/58">We&apos;re glad to have you with us.</p>
              </div>
              <div className="ml-auto hidden items-center gap-4 sm:flex">
                <button className="relative text-white/78 hover:text-white" aria-label="Search">
                  <Search size={17} />
                </button>
                <button className="relative text-white/78 hover:text-white" aria-label="Notifications">
                  <Bell size={17} />
                  <span className="absolute -top-1 -right-1 h-1.5 w-1.5 rounded-full bg-[#efb421]" />
                </button>
              </div>
            </div>
          </header>

          <div className="space-y-4 p-4 sm:p-6 lg:p-8">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {metricCards.map(({ icon: Icon, label, value, action, bg, color }) => (
                <div key={label} className="rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: bg, color }}>
                      <Icon size={19} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold text-[#697683]">{label}</p>
                      <p className="mt-1 text-lg font-bold text-[#172431]">{value}</p>
                      <p className="mt-1 text-[9px] text-[#66737f]">{action}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
              <section className="overflow-hidden rounded-lg border border-[#e5e9ed] bg-white shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
                <SectionHeading title="Upcoming Appointments" />
                {appointments.map((item) => (
                  <div key={item.title} className="flex gap-3 border-b border-[#edf0f2] p-4 last:border-0">
                    <div className="relative h-[72px] w-[104px] shrink-0 overflow-hidden rounded-md">
                      <Image src={item.image} alt={item.title} fill sizes="104px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[11px] font-bold">{item.title}</h3>
                        <span className="rounded bg-[#fff6df] px-2 py-1 text-[8px] font-bold text-[#d69200]">{item.status}</span>
                      </div>
                      <p className="mt-1 text-[9px] text-[#596875]">
                        {item.vehicle} <span className="px-1">-</span> {item.registration}
                      </p>
                      <p className="mt-2 text-[9px] text-[#596875]">- {item.date}</p>
                      <p className="mt-1 text-[9px] text-[#596875]">
                        âŒ– AUS PUNJAB MOTOR Workshop <span className="ml-3">- {item.time}</span>
                      </p>
                    </div>
                    <div className="hidden shrink-0 flex-col gap-2 sm:flex">
                      <button className="rounded border border-[#dfe4e8] px-3 py-1.5 text-[9px] font-semibold hover:border-[#d9a010]">
                        Reschedule
                      </button>
                      <button className="rounded border border-[#dfe4e8] px-3 py-1.5 text-[9px] font-semibold hover:border-[#d9a010]">
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </section>

              <section className="overflow-hidden rounded-lg border border-[#e5e9ed] bg-white shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
                <SectionHeading title="Recent Invoices" />
                {invoices.map(([number, date, amount, status]) => (
                  <div
                    key={number}
                    className="grid grid-cols-[1.2fr_1fr_auto_auto] items-center gap-2 border-b border-[#edf0f2] px-4 py-3 text-[9px] last:border-0"
                  >
                    <span className="font-bold">{number}</span>
                    <span className="text-[#65737e]">{date}</span>
                    <span
                      className={`rounded px-2 py-1 text-[8px] font-bold ${status === "Paid" ? "bg-[#eaf8ed] text-[#299450]" : "bg-[#fff1e6] text-[#ec7e26]"}`}
                    >
                      {status}
                    </span>
                    <span className="flex items-center gap-2 font-bold">
                      {amount}
                      <Download size={13} className="text-[#75818c]" />
                    </span>
                  </div>
                ))}
                <Link
                  href="/book"
                  className="m-4 block rounded border border-[#f3d88a] bg-[#fffaf0] py-2 text-center text-[9px] font-bold text-[#d89500]"
                >
                  View All Invoices
                </Link>
              </section>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
              <section className="overflow-hidden rounded-lg border border-[#e5e9ed] bg-white shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
                <SectionHeading title="My Vehicles" />
                {vehicles.map((vehicle) => (
                  <div key={vehicle.name} className="flex items-center gap-3 border-b border-[#edf0f2] px-4 py-2 last:border-0">
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-[#f1f3f5]">
                      <Image src={vehicle.image} alt={vehicle.name} fill sizes="80px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[11px] font-bold">{vehicle.name}</h3>
                        {vehicle.primary && (
                          <span className="rounded bg-[#edf4ff] px-2 py-1 text-[8px] font-bold text-[#357dd4]">Primary</span>
                        )}
                      </div>
                      <p className="mt-1 text-[9px] text-[#64727d]">{vehicle.details}</p>
                      <p className="mt-1 text-[9px] text-[#64727d]">
                        Petrol <span className="px-1">-</span> {vehicle.mileage}
                      </p>
                    </div>
                    <button className="hidden rounded border border-[#dfe4e8] px-3 py-1.5 text-[9px] font-semibold sm:block">
                      View Details
                    </button>
                    <MoreVertical size={16} className="text-[#62717d]" />
                  </div>
                ))}
                <button className="m-4 flex w-[calc(100%-2rem)] items-center justify-center gap-2 rounded border border-[#e2e6ea] py-2 text-[9px] font-semibold hover:border-[#d9a010]">
                  <Plus size={13} /> Add New Vehicle
                </button>
              </section>

              <section className="overflow-hidden rounded-lg border border-[#e5e9ed] bg-white shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
                <SectionHeading title="Service History" />
                {history.map(([title, vehicle, date, amount]) => (
                  <div
                    key={title}
                    className="grid grid-cols-[1.3fr_0.9fr_auto_auto] items-center gap-2 border-b border-[#edf0f2] px-4 py-3 text-[9px] last:border-0"
                  >
                    <span>
                      <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#f2f4f5] text-[#435563]">
                        <Wrench size={12} />
                      </span>
                      <span className="font-bold">
                        {title}
                        <small className="mt-1 block font-normal text-[#73808a]">{vehicle}</small>
                      </span>
                    </span>
                    <span className="text-[#65737e]">{date}</span>
                    <span className="rounded bg-[#eaf8ed] px-2 py-1 text-[8px] font-bold text-[#299450]">Completed</span>
                    <span className="flex items-center gap-2 font-bold">
                      {amount}
                      <ChevronRight size={14} />
                    </span>
                  </div>
                ))}
              </section>
            </div>

            <section className="overflow-hidden rounded-lg border border-[#e5e9ed] bg-white shadow-[0_3px_14px_rgba(27,43,56,0.03)]">
              <SectionHeading title="Quick Actions" action="" />
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
                {quickActions.map(({ icon: Icon, title, text, href }) => (
                  <Link
                    key={title}
                    href={href}
                    className="group flex items-start gap-3 rounded-md border border-[#e6eaed] p-3 transition hover:-translate-y-0.5 hover:border-[#e5b12a] hover:shadow-sm"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f7f8] text-[#2e4050] group-hover:bg-[#fff5d9] group-hover:text-[#d89c00]">
                      <Icon size={15} />
                    </span>
                    <span>
                      <strong className="block text-[10px] font-bold">{title}</strong>
                      <small className="mt-1 block text-[9px] leading-4 text-[#6d7982]">{text}</small>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
