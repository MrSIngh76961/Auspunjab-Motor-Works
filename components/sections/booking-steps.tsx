import { ArrowRight, CalendarDays, ClipboardCheck, ClipboardList, HeartHandshake, UserRound, CheckCircle, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem } from "@/components/ui/reveal";

const steps = [
  {
    title: "Choose service",
    text: "Select the service your vehicle needs most right now.",
    icon: ClipboardCheck,
    bgImage:
      "linear-gradient(135deg, rgba(15,31,28,0.65), rgba(10,25,20,0.72)), url('https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=800&q=80')"
  },
  {
    title: "Pick date & time",
    text: "Choose a time that fits your schedule and routine.",
    icon: CalendarDays,
    bgImage:
      "linear-gradient(135deg, rgba(15,31,28,0.65), rgba(10,25,20,0.72)), url('https://images.unsplash.com/photo-1599950753894-d84cbcce4e95?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')"
  },
  {
    title: "Confirm booking",
    text: "Review your details, confirm quickly, and secure your slot.",
    icon: ClipboardList,
    bgImage:
      "linear-gradient(135deg, rgba(15,31,28,0.65), rgba(10,25,20,0.72)), url('https://plus.unsplash.com/premium_photo-1661393393761-0e1c038c963c?q=80&w=1467&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')"
  },
  {
    title: "We take care",
    text: "Our experts handle the service with clarity and precision.",
    icon: UserRound,
    bgImage:
      "linear-gradient(135deg, rgba(15,31,28,0.65), rgba(10,25,20,0.72)), url('https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80')"
  },
  {
    title: "Service complete",
    text: "Drive away confident with quality workmanship and care.",
    icon: HeartHandshake,
    bgImage:
      "linear-gradient(135deg, rgba(15,31,28,0.65), rgba(10,25,20,0.72)), url('https://media.istockphoto.com/id/2276913448/photo/auto-mechanic-handing-car-keys-to-happy-customer.jpg?s=1024x1024&w=is&k=20&c=MAuOxL1Qeqiz2UijVTWDKhRvJuNNH0fJocFWs8jv-N4=')"
  }
] as const;

const trustBadges = [
  { label: "Transparent Pricing", icon: CheckCircle },
  { label: "Genuine Parts", icon: Zap },
  { label: "Customer Satisfaction", icon: Users }
] as const;

export function BookingSteps() {
  return (
    <section
      className="relative overflow-hidden py-20 text-white md:py-28"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(15, 31, 28, 0.92), rgba(10, 20, 18, 0.94)), url('https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=2000&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed"
      }}
    >
      <div className="absolute inset-0 opacity-25 [background:repeating-linear-gradient(45deg,rgba(201,148,35,0.03)_0_2px,transparent_2px_10px)]" />
      <div className="absolute top-0 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-[rgba(201,148,35,0.12)] to-transparent blur-[120px]" />

      <div className="container-pad relative">
        {/* Header */}
        <div className="mb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(201,148,35,0.5)] bg-[rgba(201,148,35,0.1)] px-4 py-2 backdrop-blur">
            <div className="h-1.5 w-1.5 rounded-full bg-[var(--gold)]" />
            <p className="text-[11px] font-bold tracking-[0.2em] text-[var(--gold)] uppercase">HOW BOOKING WORKS</p>
            <div className="h-1.5 w-1.5 rounded-full bg-[var(--gold)]" />
          </div>

          <h2 className="font-display mt-6 text-5xl leading-[1.1] tracking-[-0.02em] text-white uppercase md:text-[3.5rem]">
            Ready to keep your car in <span className="text-[var(--gold)]">top condition?</span>
          </h2>

          <p className="mt-4 text-lg text-white/70">Simple. Transparent. Hassle-free.</p>
          <div className="mx-auto mt-3 h-1 w-24 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent" />
        </div>

        {/* Steps */}
        <Stagger className="mb-16 mt-8 grid gap-x-4 gap-y-12 md:grid-cols-5 lg:gap-x-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={step.title}>
                <div
                  className="group relative h-full rounded-[24px] border border-[rgba(201,148,35,0.6)] bg-gradient-to-br from-[rgba(201,148,35,0.08)] to-[rgba(201,148,35,0.02)] px-4 pb-4 transition duration-500 hover:-translate-y-2 hover:border-[rgba(201,148,35,0.95)] hover:from-[rgba(201,148,35,0.18)] hover:to-[rgba(201,148,35,0.07)] hover:shadow-[0_28px_76px_rgba(0,0,0,0.34)] md:px-5 md:pb-5"
                  style={{ paddingTop: "3.25rem" }}
                >
                  {/* Top accent line */}
                  <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />

                  {/* Top-Center Floating Icon */}
                  <div
                    className="absolute left-1/2 z-10 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[var(--gold)] bg-[var(--charcoal)] text-[var(--gold)] shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition duration-300 group-hover:scale-110 group-hover:bg-[var(--gold)] group-hover:text-[#0f1f1c] group-hover:shadow-[0_0_34px_rgba(201,148,35,0.36)]"
                    style={{ top: "-32px" }}
                  >
                    <Icon size={28} />
                  </div>

                  {/* Step number */}
                  <p className="text-center text-sm font-bold tracking-[0.1em] text-[rgba(201,148,35,0.7)] uppercase">0{index + 1}</p>

                  {/* Title */}
                  <h3 className="mt-3 text-center text-[13px] leading-tight font-bold text-white uppercase">{step.title}</h3>

                  {/* Description */}
                  <p className="mt-3 text-center text-[12px] leading-5 text-white/65">{step.text}</p>

                  {/* Image */}
                  <div
                    className="relative mt-4 overflow-hidden rounded-[16px] border border-[rgba(201,148,35,0.3)] transition duration-500 group-hover:scale-[1.03] group-hover:border-[var(--gold)]/70"
                    style={{
                      aspectRatio: "4/3",
                      backgroundImage: step.bgImage,
                      backgroundSize: "cover",
                      backgroundPosition: "center"
                    }}
                  />

                  {/* Arrow */}
                  {index < steps.length - 1 && (
                    <div className="absolute top-1/2 -right-4 hidden -translate-y-1/2 text-[var(--gold)] transition duration-300 group-hover:translate-x-1 md:block">
                      <ArrowRight size={24} />
                    </div>
                  )}
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* CTA Button */}
        <div className="mb-16 flex justify-center">
          <Button
            href="/book"
            className="gap-2 rounded-full border-2 border-[var(--gold)] bg-[var(--gold)] px-8 py-4 text-base font-bold text-[#0f1f1c] uppercase transition duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(201,148,35,0.4)]"
          >
            Book a service now <ArrowRight size={20} />
          </Button>
        </div>

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-8 border-t border-[rgba(201,148,35,0.2)] pt-8">
          {trustBadges.map(({ label, icon: BadgeIcon }) => (
            <div
              key={label}
              className="group/badge flex items-center gap-2 rounded-full px-3 py-2 text-white/80 transition duration-300 hover:-translate-y-0.5 hover:bg-white/8"
            >
              <BadgeIcon size={20} className="text-[var(--gold)] transition duration-300 group-hover/badge:scale-110" />
              <span className="text-[12px] font-semibold tracking-[0.1em] uppercase">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
