"use client";

import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { siteConfig } from "@/lib/constants/site";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";
import { subscribeNewsletter } from "@/app/actions/newsletter";

export function Footer() {
  const pathname = usePathname();
  const { name, phone, landline, email, address, hours } = useWorkshopBranding();
  const [state, formAction, pending] = useActionState(subscribeNewsletter, undefined);
  const newsletterFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) newsletterFormRef.current?.reset();
  }, [state]);

  function handleNewsletterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (pathname === "/dashboard" || pathname.startsWith("/account") || pathname.startsWith("/admin")) return null;

  return (
    <footer
      className="relative overflow-hidden border-t-2 border-[var(--gold)] text-white"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(16,37,31,0.88), rgba(10,25,22,0.92)), url('https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=2000&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center"
      }}
    >
      <div className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(155deg,rgba(255,112,0,0.08)_0_1px,transparent_1px_18px)]" />
      <div className="container-pad relative grid gap-10 py-14 md:grid-cols-2 xl:grid-cols-[1.15fr_0.72fr_0.9fr_1fr_1fr]">
        <div className="flex flex-col items-start">
          <div className="rounded-md border border-[rgba(255,112,0,0.45)] bg-black p-1 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
            <BrandLogo compact />
          </div>
          <p className="mt-6 max-w-md text-sm leading-7 text-white/62">
            Premium automotive servicing, diagnostics, and workshop care built around honest advice, transparent pricing, and quality
            workmanship.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-[0.18em] text-[var(--gold)] uppercase">Quick links</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/68">
            {siteConfig.navigation.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-white">
                {item.label}
              </Link>
            ))}
            <Link href="/book" className="hover:text-white">
              Booking
            </Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-[0.18em] text-[var(--gold)] uppercase">Our services</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/68">
            {[
              "Logbook Servicing",
              "Brakes & Safety",
              "Engine Diagnostics",
              "Suspension & Steering",
              "Air Conditioning",
              "Battery Services"
            ].map((item) => (
              <Link key={item} href="/services" className="hover:text-white">
                {item}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-[0.18em] text-[var(--gold)] uppercase">Contact us</h3>
          <div className="mt-5 grid gap-4 text-sm text-white/68">
            <a className="flex gap-3 hover:text-white" href={`tel:${phone}`}>
              <Phone size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" />
              {phone}
            </a>
            {landline && (
              <a className="flex gap-3 hover:text-white" href={`tel:${landline}`}>
                <Phone size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" />
                {landline}
              </a>
            )}
            <a className="flex gap-3 hover:text-white" href={`mailto:${email}`}>
              <Mail size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" />
              {email}
            </a>
            <span className="flex gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" />
              {address}
            </span>
            <span className="flex gap-3">
              <Clock size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" />
              {hours}
            </span>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-[0.18em] text-[var(--gold)] uppercase">Newsletter</h3>
          <p className="mt-5 text-sm leading-7 text-white/62">Subscribe for service tips and updates.</p>
          <form
            ref={newsletterFormRef}
            onSubmit={handleNewsletterSubmit}
            className="mt-5 flex rounded-[12px] border border-white/12 bg-white/10 p-1 backdrop-blur-md"
          >
            <label className="sr-only" htmlFor="footer-email">
              Email address
            </label>
            <input
              id="footer-email"
              name="email"
              type="email"
              required
              placeholder="Your email address"
              className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/42"
            />
            <button
              type="submit"
              disabled={pending}
              aria-label="Subscribe"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--gold)] text-[var(--charcoal)] transition hover:bg-[var(--gold-bright)] disabled:opacity-60"
            >
              <Send size={17} />
            </button>
          </form>
          {state?.success && <p className="mt-2 text-xs font-semibold text-[var(--gold)]">Subscribed — thank you!</p>}
          {state?.error && <p className="mt-2 text-xs font-semibold text-red-400">{state.error}</p>}
        </div>
      </div>
      <div className="relative border-t border-white/10 py-5">
        <div className="container-pad flex flex-col items-center gap-2 text-center text-xs text-white/42 md:flex-row md:items-center md:justify-between md:text-left">
          <span>
            Copyright {new Date().getFullYear()} {name}. All rights reserved.
          </span>
          <span>Payments are handled in person at the workshop.</span>
        </div>
        <div className="container-pad mt-2 text-center text-xs text-white/42">
          Designed and developed by{" "}
          <a
            href="https://reinsoft.tech/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--gold)] hover:text-white"
          >
            REINSOFT IT SOLUTIONS
          </a>
        </div>
      </div>
    </footer>
  );
}
