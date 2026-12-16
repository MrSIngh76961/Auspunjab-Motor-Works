"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  CircleHelp,
  FileText,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  // Settings, -- unused while the settings nav item is disabled
  Star,
  UserRound,
  X
} from "lucide-react";
import { useState, type ComponentType, type ReactNode } from "react";
import type { AccountSection } from "@/lib/customer/mock-data";
import { useCurrentUser, useCurrentUserInitials } from "@/components/providers/current-user-context";
import { useBookingModal } from "@/components/providers/booking-modal-context";
import { useNotifications } from "@/components/providers/notifications-context";
import { BrandLogo } from "@/components/ui/brand-logo";
import { logout } from "@/app/actions/auth";
import { PortalSearch } from "@/components/customer/portal-search";

export type PortalIcon = ComponentType<{ size?: number; className?: string }>;

const navItems: { label: string; href: string; section: AccountSection; icon: PortalIcon }[] = [
  { label: "Dashboard", href: "/account", section: "dashboard", icon: LayoutDashboard },
  { label: "My Appointments", href: "/account/appointments", section: "appointments", icon: CalendarDays },
  { label: "My Vehicles", href: "/account/vehicles", section: "vehicles", icon: CarFront },
  { label: "Invoices & Payments", href: "/account/invoices", section: "invoices", icon: FileText },
  { label: "My Reviews", href: "/account/reviews", section: "reviews", icon: Star },
  { label: "Offers", href: "/account/offers", section: "offers", icon: Star },
  { label: "Notifications", href: "/account/notifications", section: "notifications", icon: Bell },
  { label: "My Profile", href: "/account/profile", section: "profile", icon: UserRound },
  // { label: "Settings", href: "/account/settings", section: "settings", icon: Settings }, -- disabled
  { label: "Help & Support", href: "/account/help", section: "help", icon: CircleHelp }
];

export function PortalShell({
  children,
  activeSection,
  title,
  eyebrow
}: {
  children: ReactNode;
  activeSection: AccountSection;
  title: string;
  eyebrow: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const currentUser = useCurrentUser();
  const bookingModal = useBookingModal();
  const { unreadCount } = useNotifications();
  const initials = useCurrentUserInitials();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_88%_0%,rgba(255,112,0,0.12),transparent_28%),linear-gradient(135deg,#f8f3e9,#edf2ef_52%,#f7f1e4)] text-[#193229]">
      <div className="flex min-h-screen">
        <AnimatePresence>
          {open && (
            <motion.button
              aria-label="Close navigation"
              className="fixed inset-0 z-40 bg-[#071c15]/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
          )}
        </AnimatePresence>
        <motion.aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[286px] -translate-x-full flex-col overflow-y-auto border-r border-[rgba(255,112,0,0.2)] bg-[linear-gradient(180deg,#102e25,#071a15_72%,#0b211a)] text-white shadow-[20px_0_70px_rgba(11,34,25,0.24)] transition-transform duration-300 lg:relative lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : ""}`}
        >
          <div className="border-b border-white/10 px-7 pt-8 pb-7">
            <div className="flex items-center gap-4">
              <div className="rounded-md border border-[rgba(255,112,0,0.45)] bg-black p-1 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
                <BrandLogo compact />
              </div>
              <div className="border-l border-white/15 pl-4">
                <p className="text-[10px] font-bold tracking-[0.24em] text-white/45 uppercase">Workshop</p>
                <p className="mt-1 text-xs font-semibold text-white/85">Driven by quality</p>
              </div>
            </div>
            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[rgba(255,112,0,0.45)] bg-[#dfebea] text-sm font-bold text-[#18352b]">
                {currentUser?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small avatar thumbnail, not worth next/image's overhead here
                  <img src={currentUser.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{currentUser?.name}</p>
                <p className="mt-1 text-xs text-white/52">Premium member</p>
              </div>
              <ChevronRight size={16} className="ml-auto text-white/40" />
            </div>
          </div>
          <nav className="flex-1 px-4 py-6">
            <p className="px-3 pb-3 text-[10px] font-bold tracking-[0.2em] text-[var(--gold)] uppercase">Customer portal</p>
            {navItems.map(({ label, href, section, icon: Icon }) => {
              const active = activeSection === section || (section === "dashboard" && pathname === "/account");
              return (
                <Link
                  key={label}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`group relative mb-1 flex min-h-12 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition duration-300 ${active ? "bg-[linear-gradient(90deg,rgba(255,112,0,0.22),rgba(255,112,0,0.06))] text-[var(--gold)] shadow-[inset_3px_0_0_#ff7000,0_8px_24px_rgba(0,0,0,0.12)]" : "text-white/68 hover:bg-white/[0.07] hover:text-white"}`}
                >
                  <Icon size={18} className={active ? "text-[var(--gold)]" : "text-white/45 group-hover:text-white/75"} />
                  <span>{label}</span>
                  {label === "Notifications" && unreadCount > 0 && (
                    <span className="ml-auto rounded-full bg-[#ff7000] px-2 py-0.5 text-[10px] font-bold text-white">{unreadCount}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="space-y-4 p-4">
            <div className="rounded-2xl border border-[rgba(255,112,0,0.3)] bg-[rgba(255,112,0,0.08)] p-4">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[rgba(255,112,0,0.15)] text-[var(--gold)]">
                  <Headphones size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold">Need a hand?</p>
                  <p className="mt-1 text-xs leading-5 text-white/58">Our team is ready to help.</p>
                </div>
              </div>
              <Link
                href="/account/help"
                className="mt-4 block rounded-lg border border-[rgba(255,112,0,0.35)] py-2.5 text-center text-xs font-bold text-[var(--gold)] transition hover:bg-[rgba(255,112,0,0.15)]"
              >
                Contact support
              </Link>
            </div>
            <form action={logout}>
              <button
                type="submit"
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/60 hover:bg-white/[0.07] hover:text-white"
              >
                <LogOut size={18} /> Logout
              </button>
            </form>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="absolute top-5 right-4 rounded-lg p-2 text-white/70 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </motion.aside>

        <div className="min-w-0 flex-1">
          <header className="relative overflow-hidden border-b border-white/10 bg-[#112d24] text-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_20%,rgba(255,112,0,0.2),transparent_28%),linear-gradient(120deg,#102d24,#183f32)]" />
            <div className="absolute top-0 right-0 h-full w-1/2 bg-[url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1300&q=80')] bg-cover bg-center opacity-20 mix-blend-screen" />
            <div className="relative flex min-h-[116px] items-center gap-4 px-5 py-6 sm:px-8 lg:px-12">
              <button
                onClick={() => setOpen(true)}
                className="rounded-xl border border-white/15 p-2.5 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu size={20} />
              </button>
              <div className="hidden text-[var(--gold)] sm:block">
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase">{eyebrow}</p>
                <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-white md:text-3xl">{title}</h1>
              </div>
              <div className="sm:hidden">
                <p className="text-[10px] font-bold tracking-[0.16em] text-[var(--gold)] uppercase">{eyebrow}</p>
                <h1 className="mt-1 text-xl font-bold">{title}</h1>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <PortalSearch />
                <Link
                  href="/account/notifications"
                  aria-label="Notifications"
                  className="relative rounded-xl border border-white/12 bg-white/[0.08] p-3 text-white/80 hover:text-white"
                >
                  <Bell size={19} />
                  {unreadCount > 0 && <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#ff7000]" />}
                </Link>
                <button
                  onClick={() => bookingModal.open()}
                  className="hidden items-center gap-2 rounded-xl bg-[#ff7000] px-4 py-3 text-xs font-black text-white shadow-[0_10px_28px_rgba(255,112,0,0.35)] transition hover:-translate-y-0.5 hover:bg-[#e05e00] sm:flex"
                >
                  <CalendarDays size={16} /> Book a service
                </button>
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-12 lg:py-10">{children}</div>
        </div>
      </div>
    </main>
  );
}

export function PortalSectionHeading({
  eyebrow,
  title,
  description,
  action,
  compact = false
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end ${compact ? "mb-5 border-b border-[#e4ebe5] px-6 pt-6 pb-5" : "mb-8"}`}
    >
      <div className="min-w-0">
        <p className="min-h-4">
          {eyebrow && (
            <span
              className={`leading-4 font-black tracking-[0.2em] text-[var(--gold)] uppercase ${compact ? "text-[10px]" : "text-[11px]"}`}
            >
              {eyebrow}
            </span>
          )}
        </p>
        <h2
          className={`font-display mt-2 max-w-full leading-[1.08] tracking-normal break-words text-[#193229] uppercase ${compact ? "text-[1.65rem] sm:text-[1.8rem]" : "text-[clamp(1.75rem,4vw,2.75rem)]"}`}
        >
          {title}
        </h2>
        {description && <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#52645c]">{description}</p>}
      </div>
      <div className="shrink-0 pb-0.5">{action}</div>
    </div>
  );
}

export function PortalCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[22px] border border-[rgba(28,75,59,0.13)] bg-white/75 shadow-[0_18px_55px_rgba(38,70,53,0.08)] backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}
