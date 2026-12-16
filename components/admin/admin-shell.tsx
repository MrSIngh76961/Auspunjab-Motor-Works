"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  CircleHelp,
  FileText,
  Gauge,
  Inbox,
  LayoutDashboard,
  Mail,
  MailCheck,
  Menu,
  Package,
  ReceiptText,
  Settings,
  Star,
  Tag,
  Users,
  UserCog,
  WalletCards,
  Wrench,
  X,
  LogOut
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { adminNav } from "@/lib/admin/mock-data";
import { BrandLogo } from "@/components/ui/brand-logo";
import { logout } from "@/app/actions/auth";
import { useCurrentUser, useCurrentUserInitials } from "@/components/providers/current-user-context";
import { useNotifications } from "@/components/providers/notifications-context";
import { NotificationBell } from "@/components/admin/notification-bell";
import { AdminSearch } from "@/components/admin/admin-search";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";
import { hasSectionAccess, type AdminResource } from "@/lib/auth/admin-permissions";

const icons = {
  dashboard: LayoutDashboard,
  appointments: CalendarDays,
  "quick-bookings": Inbox,
  calendar: Gauge,
  customers: Users,
  vehicles: CarFront,
  services: Wrench,
  invoices: FileText,
  transactions: ReceiptText,
  reviews: Star,
  offers: Tag,
  messages: Mail,
  newsletter: MailCheck,
  notifications: Bell,
  settings: Settings,
  staff: UserCog
  // help: CircleHelp -- add back when the Help Guide link below is un-commented
};
const groups = [
  ["WORKSPACE", ["dashboard", "appointments", "quick-bookings", "calendar"]],
  ["CUSTOMERS", ["customers", "vehicles"]],
  ["SERVICES", ["services"]],
  ["FINANCE", ["invoices", "transactions"]],
  ["ENGAGEMENT", ["reviews", "offers", "messages", "newsletter", "notifications"]],
  ["SYSTEM", ["settings", "staff"]]
  // ["SYSTEM", ["settings", "staff", "help"]] -- swap in once the Help Guide should show in the sidebar
] as const;

export function AdminShell({
  children,
  section,
  title,
  eyebrow
}: {
  children: ReactNode;
  section: string;
  title: string;
  eyebrow?: string;
}) {
  const [open, setOpen] = useState(false);
  const currentUser = useCurrentUser();
  const initials = useCurrentUserInitials();
  const { unreadCount } = useNotifications();
  const { name: workshopName, isOpen, todayHours } = useWorkshopBranding();
  const resolvedEyebrow = eyebrow ?? `${workshopName} WORKSHOP`;
  const canAccess = (key: AdminResource) => hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, key);
  const visibleGroups = groups
    .map(([label, keys]) => [label, keys.filter((key) => canAccess(key as AdminResource))] as const)
    .filter(([, keys]) => keys.length > 0);
  const canAccessSettings = canAccess("settings");
  return (
    <main className="min-h-screen bg-[#edf0e9] text-[#17342b]">
      <div className="flex min-h-screen">
        <AnimatePresence>
          {open && (
            <motion.button
              aria-label="Close admin navigation"
              className="fixed inset-0 z-40 bg-[#071c15]/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
          )}
        </AnimatePresence>
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[278px] -translate-x-full flex-col overflow-y-auto border-r border-[rgba(255,112,0,0.25)] bg-[linear-gradient(180deg,#0b2b24,#071a18_75%,#0a2520)] text-white shadow-[20px_0_80px_rgba(4,28,22,0.25)] transition-transform duration-300 lg:relative lg:translate-x-0 ${open ? "translate-x-0" : ""}`}
        >
          <div className="border-b border-white/10 px-7 pt-7 pb-6">
            <BrandLogo />
            {canAccessSettings ? (
              <Link
                href="/admin/settings"
                onClick={() => setOpen(false)}
                className="mt-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 transition hover:border-[rgba(255,112,0,0.35)] hover:bg-white/[0.09]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(255,112,0,0.45)] bg-[#dfe9e3] text-sm font-black text-[#17342b]">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{currentUser?.name}</p>
                  <p className="mt-1 truncate text-xs text-white/50">{currentUser?.email}</p>
                </div>
                <ChevronRight className="ml-auto shrink-0 text-white/35" size={17} />
              </Link>
            ) : (
              <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(255,112,0,0.45)] bg-[#dfe9e3] text-sm font-black text-[#17342b]">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{currentUser?.name}</p>
                  <p className="mt-1 truncate text-xs text-white/50">{currentUser?.email}</p>
                </div>
              </div>
            )}
          </div>
          <nav className="flex-1 px-4 py-6">
            {visibleGroups.map(([label, keys]) => (
              <div key={label} className="mb-6">
                <p className="px-3 pb-2 text-[10px] font-black tracking-[0.2em] text-[var(--gold)]">{label}</p>
                {keys.map((key) => {
                  const item = adminNav.find((entry) => entry.section === key)!;
                  const Icon = icons[key as keyof typeof icons];
                  const active = section === key;
                  return (
                    <Link
                      key={key}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`mb-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition ${active ? "bg-[linear-gradient(90deg,rgba(255,112,0,0.22),rgba(255,112,0,0.05))] text-[var(--gold)] shadow-[inset_3px_0_0_#ff7000,0_8px_22px_rgba(0,0,0,0.16)]" : "text-white/65 hover:bg-white/[0.07] hover:text-white"}`}
                    >
                      <Icon size={18} className={active ? "text-[var(--gold)]" : "text-white/45"} />
                      <span>{item.label}</span>
                      {key === "notifications" && unreadCount > 0 && (
                        <span className="ml-auto rounded-full bg-[#ff7000] px-2 py-0.5 text-[10px] font-black text-white">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="space-y-3 p-4">
            <div className="rounded-2xl border border-[rgba(255,112,0,0.3)] bg-[rgba(255,112,0,0.08)] p-4">
              <div className="flex items-center gap-3">
                <span className={`h-3 w-3 rounded-full ${isOpen ? "bg-[#57c479] shadow-[0_0_14px_#57c479]" : "bg-white/30"}`} />
                <div>
                  <p className="text-sm font-bold">{isOpen ? "Workshop Open" : "Workshop Closed"}</p>
                  <p className="mt-1 text-xs text-white/55">{todayHours}</p>
                </div>
              </div>
            </div>
            <p className="px-1 text-center text-[10px] font-semibold tracking-[0.08em] text-white/30">
              v{process.env.NEXT_PUBLIC_APP_VERSION}
              {process.env.NEXT_PUBLIC_BUILD_TIME
                ? ` · ${new Date(process.env.NEXT_PUBLIC_BUILD_TIME).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`
                : ""}
            </p>
            <form action={logout}>
              <button
                type="submit"
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/60 hover:bg-white/[0.07] hover:text-white"
              >
                <LogOut size={18} /> Logout
              </button>
            </form>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="absolute top-5 right-4 p-2 text-white/70 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </aside>
        <section className="min-w-0 flex-1">
          <header className="relative overflow-hidden border-b border-[rgba(255,112,0,0.25)] bg-[linear-gradient(120deg,#113c31,#0a2724)] text-white">
            <div className="absolute top-0 right-0 h-full w-1/2 bg-[url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=82')] bg-cover bg-center opacity-20 mix-blend-screen" />
            <div className="relative flex min-h-[120px] items-center gap-4 px-5 py-6 sm:px-8 lg:px-12">
              <button
                onClick={() => setOpen(true)}
                className="rounded-xl border border-white/15 p-2.5 lg:hidden"
                aria-label="Open admin navigation"
              >
                <Menu size={20} />
              </button>
              <div>
                <p className="text-[11px] font-black tracking-[0.22em] text-[var(--gold)] uppercase">{resolvedEyebrow}</p>
                <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] md:text-3xl">{title}</h1>
                <p className="mt-1 text-sm text-white/55">Here&apos;s what&apos;s happening at {workshopName} today.</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <AdminSearch />
                <NotificationBell />
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-12 lg:py-10">{children}</div>
        </section>
      </div>
    </main>
  );
}

export function AdminCard({ children, className = "", style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      style={style}
      className={`rounded-[22px] border border-[rgba(27,76,61,0.14)] bg-[#fffdf7]/85 shadow-[0_18px_55px_rgba(38,70,53,0.08)] backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}
