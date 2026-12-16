"use client";

import Link from "next/link";
import { CalendarCheck, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Wrench } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { adminLogin } from "@/app/actions/admin-auth";
import { Button } from "@/components/ui/button";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";

export function AdminAuthPanel() {
  const [state, formAction, pending] = useActionState(adminLogin, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const { name: workshopName } = useWorkshopBranding();

  const benefits = [
    {
      icon: CalendarCheck,
      title: "Manage appointments",
      text: "Confirm, reschedule, and track every booking across the workshop."
    },
    {
      icon: Wrench,
      title: "Run the floor",
      text: "Keep vehicles, services, and invoices moving from one dashboard."
    },
    {
      icon: ShieldCheck,
      title: "Admin only",
      text: `This area is restricted to ${workshopName} workshop staff.`
    }
  ];

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <section
      className="relative min-h-[calc(100vh-80px)] overflow-hidden py-16 md:py-24"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(10,22,20,0.88), rgba(21,47,40,0.72) 46%, rgba(12,18,16,0.86)), url('https://images.unsplash.com/photo-1727893141025-35d62b3f4a03?q=80&w=1611&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')",
        backgroundPosition: "center",
        backgroundSize: "cover"
      }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(201,148,35,0.12)_0_1px,transparent_1px_22px)]" />
      <div className="container-pad relative grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch">
        <div
          className="relative overflow-hidden rounded-[28px] p-8 text-white shadow-[0_28px_80px_rgba(0,0,0,0.32)] md:p-10"
          style={{
            backgroundImage:
              "linear-gradient(150deg, rgba(10,25,22,0.88), rgba(23,53,45,0.66)), url('https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80')",
            backgroundPosition: "center",
            backgroundSize: "cover"
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(228,178,74,0.25),transparent_32%)]" />
          <div className="relative">
            <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">{workshopName} Workshop</p>
            <h1 className="font-display mt-6 text-5xl leading-[0.9] tracking-tight uppercase md:text-6xl">
              Admin
              <br />
              <span className="text-[var(--gold)]">Access</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-white/78">
              Sign in to manage bookings, customers, vehicles, invoices, and everything else running the workshop.
            </p>
          </div>

          <div className="relative mt-10 grid gap-4">
            {benefits.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-4 rounded-2xl border border-white/14 bg-black/28 p-4 backdrop-blur-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[rgba(201,148,35,0.14)] text-[var(--gold)]">
                    <Icon size={22} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-[0.08em] uppercase">{item.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-white/68">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-[28px] border border-white/35 bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(247,240,227,0.78)_48%,rgba(201,148,35,0.18))] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.24)] backdrop-blur-xl md:p-8">
          <div>
            <p className="text-[11px] font-bold tracking-[0.24em] text-[var(--gold)] uppercase">Welcome Back</p>
            <h2 className="font-display mt-3 text-4xl leading-none text-[var(--charcoal)] uppercase">Access Your Account</h2>
            <p className="mt-3 text-sm leading-6 text-black/58">Use your email and password to continue to your service dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {state?.error ? (
              <p className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
            ) : null}

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Email Address</span>
              <span className="relative block">
                <Mail className="absolute top-1/2 left-4 -translate-y-1/2 text-black/35" size={18} />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-[14px] border border-[rgba(201,148,35,0.2)] bg-white/65 px-12 py-3.5 text-[var(--charcoal)] transition placeholder:text-black/35 focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none"
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Password</span>
              <span className="relative block">
                <KeyRound className="absolute top-1/2 left-4 -translate-y-1/2 text-black/35" size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  minLength={8}
                  placeholder="Enter your password"
                  className="w-full rounded-[14px] border border-[rgba(201,148,35,0.2)] bg-white/65 px-12 py-3.5 pr-12 text-[var(--charcoal)] transition placeholder:text-black/35 focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-4 -translate-y-1/2 text-black/35 transition hover:text-[var(--gold)]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <label className="inline-flex items-center gap-2 text-black/58">
                <input type="checkbox" name="remember" className="h-4 w-4 rounded accent-[var(--gold)]" />
                Remember me
              </label>
              <Link href="/admin/forgot-password" className="font-semibold text-[var(--gold)] hover:text-[var(--charcoal)]">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" disabled={pending} className="w-full rounded-[14px] uppercase disabled:opacity-60">
              {pending ? "Please wait..." : "Sign In"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
