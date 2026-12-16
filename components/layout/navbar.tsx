"use client";

import { Calendar, Facebook, Instagram, Mail, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/constants/site";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { name, phone, landline, email } = useWorkshopBranding();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname === "/dashboard" || pathname.startsWith("/account") || pathname.startsWith("/admin")) return null;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Utility rail */}
      <div className="hidden border-b border-white/10 bg-[#040b0e] text-xs font-semibold tracking-[0.16em] text-white/55 uppercase md:block">
        <div className="mx-auto flex w-[calc(100%-24px)] max-w-[1320px] items-center justify-between gap-6 py-[10px]">
          <div className="flex items-center gap-5">
            <span className="text-[var(--gold-bright)]">{name}</span>
            <span className="hidden text-white/35 lg:inline">Premium automotive care</span>
          </div>
          <div className="flex items-center gap-5">
            <a className="inline-flex items-center gap-2 transition hover:text-[var(--gold-bright)]" href={`tel:${phone}`}>
              <Phone size={12} className="text-[var(--gold-bright)]" />
              <span>{phone}</span>
            </a>
            {landline && (
              <a className="hidden items-center gap-2 transition hover:text-[var(--gold-bright)] lg:inline-flex" href={`tel:${landline}`}>
                <Phone size={12} className="text-[var(--gold-bright)]" />
                <span>{landline}</span>
              </a>
            )}
            <a className="hidden items-center gap-2 transition hover:text-[var(--gold-bright)] lg:inline-flex" href={`mailto:${email}`}>
              <Mail size={12} className="text-[var(--gold-bright)]" />
              <span>{email}</span>
            </a>
            <div className="hidden items-center gap-4 border-l border-white/10 pl-5 text-white/45 lg:flex">
              <a
                href="https://www.facebook.com/share/1YmfpJUNqu/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-[var(--gold)]"
              >
                <Facebook size={16} />
              </a>
              <a
                href="https://www.instagram.com/auspunjabmotorworks"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-[var(--gold)]"
              >
                <Instagram size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav
        className={cn(
          "border-b border-[rgba(255,112,0,0.24)] transition-all duration-500",
          scrolled ? "bg-[#07141d]/98 shadow-[0_20px_60px_rgba(0,0,0,0.28)] backdrop-blur-2xl" : "bg-[#07141d]/96 backdrop-blur-xl"
        )}
      >
        <div className="mx-auto flex h-[82px] w-[calc(100%-24px)] max-w-[1320px] items-center justify-between gap-4 md:gap-8">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="rounded-md border border-[rgba(255,112,0,0.45)] bg-black p-1 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
              <BrandLogo compact />
            </div>
            <div className="hidden border-l border-white/15 pl-4 sm:block">
              <p className="text-[10px] font-bold tracking-[0.24em] text-white/45 uppercase">Workshop</p>
              <p className="mt-1 text-xs font-semibold text-white/85">Driven by quality</p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden flex-1 items-center justify-center gap-1 lg:flex xl:gap-3">
            {siteConfig.navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative px-4 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-colors",
                  pathname === item.href ? "text-[var(--gold-bright)]" : "text-[rgba(255,255,255,0.72)] hover:text-white"
                )}
              >
                <span className="relative z-10">{item.label}</span>
                <span
                  className={cn(
                    "absolute inset-x-3 bottom-0 h-px origin-center bg-gradient-to-r from-transparent via-[var(--gold-bright)] to-transparent transition-transform",
                    pathname === item.href ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  )}
                />
              </Link>
            ))}
          </div>

          {/* Desktop CTA Button */}
          <div className="hidden items-center gap-3 lg:flex">
            <Button
              href="/account"
              variant="glass"
              className="gap-2 border-white/20 bg-white/[0.06] px-5 py-2.5 text-[11px] font-bold tracking-[0.08em] uppercase shadow-none hover:bg-white/[0.12]"
            >
              Customer Portal
            </Button>
            <Button
              href="/book"
              className="group relative gap-2 overflow-hidden rounded-full bg-[var(--gold)] px-6 py-2.5 text-[11px] font-bold tracking-[0.1em] text-white uppercase shadow-[0_12px_30px_rgba(255,112,0,0.35)] transition-all hover:bg-[#e05e00]"
            >
              <Calendar size={16} />
              Book Now
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-white/[0.06] text-white backdrop-blur-md transition hover:border-[var(--gold)] hover:text-[var(--gold-bright)] lg:hidden"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {open ? (
          <div className="border-t border-white/10 bg-[#07141d] backdrop-blur-xl lg:hidden">
            <div className="container-pad space-y-1 py-5">
              {siteConfig.navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block rounded-md px-4 py-3 text-xs font-bold tracking-[0.12em] uppercase transition",
                    pathname === item.href
                      ? "bg-white/[0.08] text-[var(--gold-bright)]"
                      : "text-[rgba(255,255,255,0.72)] hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <Button href="/book" className="mt-4 w-full rounded-md bg-[var(--gold)] text-[#0f1f1c]" onClick={() => setOpen(false)}>
                Book a Service
              </Button>
              <Button
                href="/account"
                variant="glass"
                className="mt-2 w-full rounded-md border-white/20 bg-white/[0.06]"
                onClick={() => setOpen(false)}
              >
                Customer Portal
              </Button>
            </div>
          </div>
        ) : null}
      </nav>
    </header>
  );
}
