import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock3,
  Gauge,
  Handshake,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Wrench,
  ClipboardList,
  FileText,
  CheckCircle2,
  Cpu
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { BrandsStrip } from "@/components/sections/brands-strip";
import { ServiceDifference } from "@/components/sections/service-difference";
import { Reviews } from "@/components/sections/reviews";
import { getReviews } from "@/lib/api/review-service";
import { getWorkshopProfile } from "@/lib/settings/dal";
import { pageSocialMetadata } from "@/lib/seo";

const ABOUT_TITLE = "About AUSPUNJAB MOTOR WORKS | Premium Automotive Service";
const PAGE_DESCRIPTION =
  "Learn about AUSPUNJAB MOTOR WORKS, a premium automotive workshop built around expert diagnostics, transparent advice, and careful vehicle service.";

export const metadata: Metadata = {
  title: { absolute: ABOUT_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/about"
  },
  ...pageSocialMetadata(ABOUT_TITLE, PAGE_DESCRIPTION, "/about")
};

const values = [
  [Handshake, "Honesty & transparency", "We believe in honest advice and clear, upfront pricing."],
  [BadgeCheck, "Quality workmanship", "We use genuine quality parts and follow best-practice standards."],
  [UsersRound, "Customer first", "Your trust and satisfaction drive everything we do."],
  [Sparkles, "Continuous improvement", "We keep investing in our people, tools, and techniques."]
] as const;

const team = [
  ["John Mitchell", "Workshop Manager", "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=85"],
  ["Daniel Nguyen", "Senior Technician", "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=600&q=85"],
  ["Michael Roberts", "Diagnostic Expert", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=85"],
  [
    "Liam Anderson",
    "Mechanical Specialist",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=85"
  ],
  ["Arjun Patel", "Service Advisor", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=85"]
] as const;

export default async function AboutPage() {
  const reviews = await getReviews();
  const { name } = await getWorkshopProfile();

  return (
    <main className="overflow-hidden bg-[#f8f0e2] pt-20 text-[#253b31] md:pt-24">
      {/* Hero Section - Restored to original design with orange highlights */}
      <section className="relative isolate overflow-hidden bg-[#071d17] py-12 text-white md:py-16">
        <Image
          src="https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=2200&q=88"
          alt={`Premium vehicle outside the ${name} workshop`}
          fill
          sizes="100vw"
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,18,13,0.96),rgba(4,28,20,0.78)_44%,rgba(4,28,20,0.12))]" />
        <div className="container-pad grid items-center gap-8 lg:grid-cols-[0.84fr_1.16fr]">
          <Reveal className="relative z-10 lg:pl-1">
            <p className="text-[10px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">About us</p>
            <h1 className="font-display mt-5 max-w-xl text-5xl leading-[0.92] text-white uppercase md:text-6xl">
              Passion for cars,
              <br />
              commitment to <span className="text-[var(--gold)]">quality</span>
            </h1>
            <p className="mt-7 max-w-lg text-sm leading-7 text-white/72 md:text-base">
              At {name}, we treat every vehicle as if it were our own. Our mission is to provide top-quality automotive services with
              unmatched customer care.
            </p>
            <div className="mt-12 grid max-w-[700px] gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
              {[
                [Wrench, "Modern workshop", "State-of-the-art equipment"],
                [UsersRound, "Skilled technicians", "Experienced & certified"],
                [Handshake, "Customer first", "Your satisfaction is our priority"]
              ].map(([Icon, title, text]) => (
                <div
                  key={title as string}
                  className="group relative overflow-hidden rounded-[16px] border border-white/5 bg-white/[0.02] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/40 hover:bg-[#0a251e]/90 hover:shadow-[0_20px_40px_rgba(255,112,0,0.15)]"
                >
                  {/* Subtle top glow on hover */}
                  <span className="absolute inset-x-4 top-0 h-[2px] bg-[linear-gradient(90deg,transparent,var(--gold),transparent)] opacity-0 transition duration-500 group-hover:opacity-100" />

                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[var(--gold)]/30 bg-[var(--gold)]/10 text-[var(--gold)] shadow-[inset_0_0_15px_rgba(255,112,0,0.05)] transition-all duration-500 group-hover:scale-110 group-hover:border-[var(--gold)] group-hover:bg-[var(--gold)]/20 group-hover:shadow-[0_0_25px_rgba(255,112,0,0.25)]">
                    <Icon size={22} className="transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-12" />
                  </span>

                  <strong className="block text-[13px] font-bold tracking-[0.02em] text-white transition-colors duration-500 group-hover:text-[var(--gold)]">
                    {title as string}
                  </strong>
                  <small className="mt-1.5 block text-[11px] leading-relaxed text-white/50 transition-colors duration-500 group-hover:text-white/85">
                    {text as string}
                  </small>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal
            delay={0.1}
            className="relative -mr-20 min-h-[370px] rounded-l-[48%] rounded-r-none border-y border-l border-[var(--gold)] shadow-[-20px_25px_70px_rgba(0,0,0,0.3)] sm:min-h-[470px] lg:min-h-[510px]"
          >
            {/* Badge 1: Header-Style Logo Container (Shifted to top-right and animated) */}
            <div className="animate-float absolute top-8 right-28 z-20 flex items-center gap-3 rounded-md border border-[rgba(255,112,0,0.45)] bg-black/90 p-2 shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-sm md:right-32">
              <BrandLogo compact />
              <div className="border-l border-white/15 pl-2.5 text-left">
                <p className="text-[9px] font-bold tracking-[0.2em] text-[var(--gold)] uppercase">AUSPUNJAB</p>
                <p className="text-[8px] font-semibold text-white/70">Driven by quality</p>
              </div>
            </div>

            {/* Badge 2: Certified Service (Shifted to bottom-right and animated) */}
            <div className="animate-float-delayed absolute right-28 bottom-16 z-20 flex items-center gap-2.5 rounded-md border border-white/20 bg-[#143329]/90 px-3 py-2 text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-sm md:right-32">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--gold)] text-white">
                <ShieldCheck size={14} />
              </span>
              <div className="text-left">
                <p className="text-[9px] font-bold tracking-wider text-[var(--gold-bright)] uppercase">Certified Service</p>
                <p className="text-[8px] text-white/70">100% Satisfaction Guarantee</p>
              </div>
            </div>

            {/* Badge 3: Active Status (Shifted to top-left curve boundary and animated) */}
            <div className="animate-float-slow absolute top-8 left-2 z-20 flex items-center gap-2 rounded-md border border-white/20 bg-black/80 px-3 py-2 text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-sm md:left-4">
              <span className="flex h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <div className="text-left">
                <p className="text-[9px] font-bold tracking-wider text-white uppercase">Active Workshop</p>
                <p className="text-[8px] text-white/70">Taking bookings online</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Our Story Section - Premium 2-Column Layout */}
      <section className="relative overflow-hidden bg-[#f3ede1] py-20 md:py-28">
        {/* Subtle Background Contours */}
        <div className="pointer-events-none absolute top-0 right-0 h-full w-full overflow-hidden opacity-30">
          <div className="absolute -top-[20%] -right-[10%] h-[800px] w-[800px] rounded-full border border-[var(--gold)]/20" />
          <div className="absolute -top-[10%] -right-[5%] h-[600px] w-[600px] rounded-full border border-[var(--gold)]/20" />
          <div className="absolute top-[0%] right-[0%] h-[400px] w-[400px] rounded-full border border-[var(--gold)]/20" />
        </div>

        <div className="container-pad relative z-10">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center xl:gap-20">
            {/* Left Column: Text & Stats */}
            <div className="flex flex-col justify-center lg:pr-8">
              <Reveal className="text-center lg:text-left">
                <div className="flex items-center justify-center gap-4 lg:justify-start">
                  <p className="text-[11px] font-bold tracking-[0.25em] text-[var(--gold)] uppercase">Our story</p>
                  <div className="flex items-center">
                    <div className="h-[1px] w-12 bg-[var(--gold)]" />
                    <div className="ml-1 h-1.5 w-1.5 rotate-45 border border-[var(--gold)]" />
                  </div>
                </div>

                <h2 className="font-display mt-8 text-4xl leading-[1.05] tracking-[-0.02em] text-[#2c3d33] uppercase md:text-5xl lg:text-[52px]">
                  Driven by passion.
                  <br />
                  <span className="text-[var(--gold)]">
                    Delivered with
                    <br />
                    honesty.
                  </span>
                </h2>

                <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[#4a554e]">
                  <p>
                    {name} was built on the belief that car owners deserve more than just a quick fix &mdash; they deserve honest advice,
                    transparent pricing, and workmanship they can rely on.
                  </p>
                  <p>
                    From a small workshop to a trusted automotive service centre, our journey has always been about one thing: earning the
                    trust of our customers through quality, reliability and care.
                  </p>
                </div>
              </Reveal>

              {/* Stats Box with High-End Animations */}
              <Reveal
                delay={0.2}
                className="mt-12 w-full rounded-[20px] border border-[#e6dec8] bg-[#fdfbf6] p-6 shadow-[0_15px_40px_rgba(71,54,25,0.06)]"
              >
                <div className="grid grid-cols-2 gap-y-8 divide-black/5 sm:grid-cols-4 sm:divide-x">
                  {[
                    [ShieldCheck, "10+", "Years experience"],
                    [UsersRound, "5000+", "Happy customers"],
                    [Wrench, "30+", "Expert technicians"],
                    [Handshake, "100%", "Customer satisfaction"]
                  ].map(([Icon, value, label]) => (
                    <div key={label as string} className="group flex cursor-default flex-col items-center text-center sm:px-2">
                      <div className="mb-3 text-[var(--gold)] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-3 group-hover:scale-[1.3] group-hover:drop-shadow-[0_8px_16px_rgba(201,148,35,0.4)]">
                        <Icon
                          size={28}
                          strokeWidth={1.5}
                          className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-[15deg]"
                        />
                      </div>
                      <strong className="font-display text-2xl text-[var(--gold)] transition-all duration-500 group-hover:tracking-wider group-hover:text-[#b37a12] md:text-3xl">
                        {value as string}
                      </strong>
                      <span className="mt-1.5 text-[8px] font-bold tracking-[0.1em] text-black/60 uppercase transition-colors duration-500 group-hover:text-black">
                        {label as string}
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            {/* Right Column: Large Image & Badges */}
            <Reveal delay={0.3} className="relative mx-auto h-[400px] w-full max-w-md lg:h-[540px] lg:max-w-[500px]">
              {/* Main Image Container */}
              <div className="relative h-full w-full overflow-hidden rounded-[40px] border-[8px] border-[#fdfbf6] bg-white shadow-[0_30px_60px_rgba(71,54,25,0.15)]">
                <Image
                  src="https://images.unsplash.com/photo-1711386689622-1cda23e10217?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                  alt="Customer handshake"
                  fill
                  className="object-cover transition-transform duration-[1500ms] hover:scale-105"
                />
              </div>

              {/* Floating Blue Pill */}
              <div className="animate-float absolute top-8 left-8 z-20 flex items-center gap-2 rounded-full bg-[#3b66d8] px-5 py-2.5 text-white shadow-[0_12px_30px_rgba(59,102,216,0.3)]">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                  <span className="block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                </div>
                <span className="text-[10px] font-bold tracking-widest text-white uppercase">Vision in action</span>
              </div>

              {/* Floating Dark Banner */}
              <div className="absolute right-6 bottom-6 left-6 z-20 flex items-center gap-5 rounded-[24px] bg-[#2a2a2a]/95 p-5 shadow-[0_20px_40px_rgba(0,0,0,0.4)] backdrop-blur-md transition-transform duration-500 hover:-translate-y-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/30 bg-[var(--gold)]/10 text-[var(--gold)]">
                  <Gauge size={20} className="text-[var(--gold)]" />
                </div>
                <p className="pr-2 text-[13px] leading-relaxed font-medium text-white/90">
                  Reliable automotive systems that balance safety, performance, and peace of mind.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Our Values Section - Fixed BG Image and Gradient Opacity to show clearly */}
      <section className="bg-[#f8f0e2] px-4 py-12 md:px-6 md:py-16">
        <div className="container-pad group/values relative rounded-[16px] border border-[var(--gold)]/60 bg-[#071d17] text-white">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[15px]">
            <Image
              src="https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1800&q=86"
              alt={`${name} technician working on a vehicle`}
              fill
              sizes="100vw"
              className="object-cover opacity-60 transition duration-[1200ms] group-hover/values:scale-105"
            />
            {/* Custom opacity gradients to let the image show through clearly while matching the dark green hero tone */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#071d17]/96 via-[#071d17]/82 to-[#071d17]/58" />
          </div>

          <p
            className="absolute left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--gold)]/60 bg-[#071d17] px-5 py-1.5 text-center text-[10px] font-bold tracking-[0.25em] text-[var(--gold-bright)] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
            style={{ top: "-15px" }}
          >
            Our values
          </p>

          <div className="relative z-10 px-6 pt-12 pb-10 md:px-12 md:pt-14 md:pb-14">
            <Reveal>
              <h2 className="font-display mx-auto max-w-2xl text-center text-4xl leading-none text-white uppercase md:text-5xl">
                The values that drive everything we do.
              </h2>

              <div className="mt-12 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {values.map(([Icon, title, text]) => (
                  <div
                    key={title as string}
                    className="group/card relative rounded-xl border border-white/10 bg-white/[0.06] px-5 pb-5 shadow-[0_12px_30px_rgba(0,0,0,0.2)] backdrop-blur-sm transition duration-300 hover:-translate-y-1.5 hover:border-[var(--gold-bright)]/70 hover:bg-white/[0.12] hover:shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
                    style={{ paddingTop: "2.25rem" }}
                  >
                    <span
                      className="absolute left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--gold-bright)]/60 bg-[var(--charcoal)] text-[var(--gold-bright)] shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition duration-300 group-hover/card:scale-110 group-hover/card:border-[var(--gold-bright)] group-hover/card:bg-[var(--gold)] group-hover/card:text-[#071d17]"
                      style={{ top: "-24px" }}
                    >
                      <Icon size={21} />
                    </span>
                    <strong className="block text-center text-sm font-bold text-white transition duration-300 group-hover/card:text-[var(--gold-bright)]">
                      {title as string}
                    </strong>
                    <small className="mt-2 block text-center text-xs leading-5 text-white/62 transition duration-300 group-hover/card:text-white/80">
                      {text as string}
                    </small>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* New Section 1: Our Process (Customer Journey) */}
      <section className="border-b border-[var(--gold)]/20 bg-[#fcf7ee] py-12 md:py-20">
        <div className="container-pad">
          <Reveal className="text-center">
            <p className="text-[10px] font-bold tracking-[0.25em] text-[var(--gold)] uppercase">Our process</p>
            <h2 className="font-display mt-3 text-4xl leading-none text-[#294338] uppercase md:text-5xl">How we care for your vehicle</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-black/58">
              We follow a transparent, systematic workflow to ensure your vehicle receives dealer-level service with total honesty.
            </p>
          </Reveal>

          <Stagger className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                ClipboardList,
                "01",
                "Detailed Diagnostics",
                "We trace performance, electrical, and mechanical symptoms with dealer-grade equipment."
              ],
              [
                FileText,
                "02",
                "Transparent Consultation",
                "We provide a clear breakdown of recommendations and options before any work starts."
              ],
              [
                Wrench,
                "03",
                "Precision Servicing",
                "Certified mechanics service your car using premium parts following manufacturer manuals."
              ],
              [
                CheckCircle2,
                "04",
                "Final Road-Test",
                "Every car undergoes road testing and multi-point inspections to ensure total road readiness."
              ]
            ].map(([Icon, step, title, text]) => (
              <StaggerItem key={title as string}>
                <div
                  className="group/process relative h-full rounded-2xl border border-[var(--gold)]/30 bg-[#fffaf0] px-6 pb-6 shadow-[0_12px_32px_rgba(71,54,25,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--gold)] hover:bg-white hover:shadow-[0_24px_50px_rgba(71,54,25,0.1)]"
                  style={{ paddingTop: "2.5rem" }}
                >
                  {/* Decorative step number in background */}
                  <span className="font-display absolute top-4 right-6 text-6xl font-black text-black/[0.04] transition-colors duration-300 group-hover/process:text-[var(--gold)]/10">
                    {step as string}
                  </span>

                  <span
                    className="absolute left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--gold)]/60 bg-[#fffbf4] text-[var(--gold)] shadow-[0_8px_20px_rgba(71,54,25,0.08)] transition duration-300 group-hover/process:scale-110 group-hover/process:bg-[var(--gold)] group-hover/process:text-white"
                    style={{ top: "-24px" }}
                  >
                    <Icon size={22} />
                  </span>

                  <h3 className="font-display text-center text-lg font-bold text-[#294338] uppercase transition-colors duration-300 group-hover/process:text-[var(--gold)]">
                    {title as string}
                  </h3>
                  <p className="mt-3 text-center text-xs leading-5 text-black/55">{text as string}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* New Section 2: Workshop Facilities */}
      <section className="relative border-t border-b border-[var(--gold)]/20 bg-[#07110f] py-14 text-white md:py-20">
        {/* Background elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 opacity-20 [background:repeating-linear-gradient(155deg,rgba(255,112,0,0.05)_0_1px,transparent_1px_20px)]" />
          <div className="absolute top-20 -left-20 h-72 w-72 rounded-full bg-[var(--gold)]/5 blur-[120px]" />
          <div className="absolute -right-20 bottom-20 h-72 w-72 rounded-full bg-emerald-500/5 blur-[120px]" />
        </div>

        <div className="container-pad relative z-20">
          <p
            className="absolute left-0 z-20 inline-block rounded-full border border-[var(--gold)]/50 bg-[#07110f] px-5 py-1.5 text-[10px] font-bold tracking-[0.25em] text-[var(--gold-bright)] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
            style={{ top: "-70px" }}
          >
            Our workshop
          </p>
        </div>

        <div className="container-pad relative z-10">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <Reveal>
              <h2 className="font-display text-4xl leading-[0.95] text-balance uppercase md:text-5xl">State-of-the-art facilities</h2>
              <p className="mt-6 text-sm leading-7 text-white/72">
                We invest heavily in the latest diagnostic computers, specialized service tooling, and precise setup jigs. This allows us to
                provide dealer-standard servicing at transparent independent prices.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  "OEM-grade electrical & control module scanners",
                  "Computerized 3D wheel alignment system",
                  "Dedicated climate-controlled AC service rigs",
                  "Double-check road safety validation logs"
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[rgba(255,112,0,0.15)] text-[var(--gold-bright)]">
                      <BadgeCheck size={12} />
                    </span>
                    <span className="text-xs font-semibold text-white/85">{item}</span>
                  </div>
                ))}
              </div>
            </Reveal>

            <Stagger className="mt-4 grid gap-x-4 gap-y-10 sm:grid-cols-2">
              {[
                [
                  "https://images.unsplash.com/photo-1658351354155-e854d19233e0?q=80&w=855&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                  "Electrical & Diagnostics",
                  "Dealer-equivalent OBD interface scanners that talk to Mercedes, BMW, Audi, and classic models.",
                  Cpu
                ],
                [
                  "https://images.unsplash.com/photo-1727893467393-24bc37e8a117?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                  "Underbody & Alignment",
                  "Precise laser-guided tracking gear to correctly restore chassis geometry and steering responses.",
                  Gauge
                ],
                [
                  "https://images.unsplash.com/photo-1702146715274-d466e629ecc2?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                  "Genuine Spares Locker",
                  "Direct stocking of top-grade filters, synthetic lubricants, fluids and OE structural components.",
                  Wrench
                ],
                [
                  "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
                  "Quality Control Bays",
                  "Purpose-built post-service check-out lifts where oil level resets and logbooks are verified.",
                  ShieldCheck
                ]
              ].map(([img, title, desc, Icon]) => {
                const LucideIcon = Icon as any;
                return (
                  <StaggerItem key={title as string}>
                    <div className="group/facility relative rounded-xl border border-white/10 bg-[#0a1814] p-4 transition duration-300 hover:-translate-y-1 hover:border-[var(--gold-bright)]/60 hover:bg-[#0c1f1a]">
                      <span
                        className="absolute left-1/2 z-20 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--gold-bright)]/70 bg-[#07110f] text-[var(--gold-bright)] shadow-[0_8px_20px_rgba(0,0,0,0.4)] transition duration-300 group-hover/facility:scale-110 group-hover/facility:border-[var(--gold)] group-hover/facility:bg-[var(--gold)] group-hover/facility:text-[#07110f]"
                        style={{ top: "-20px" }}
                      >
                        <LucideIcon size={17} />
                      </span>

                      <div className="relative h-32 w-full overflow-hidden rounded-lg">
                        <Image
                          src={img as string}
                          alt={title as string}
                          fill
                          className="object-cover transition duration-700 group-hover/facility:scale-105"
                          sizes="260px"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#07110f]/85 via-transparent to-transparent" />
                      </div>

                      <div className="relative" style={{ paddingTop: "1.65rem" }}>
                        <h3
                          className="font-display absolute left-1/2 z-10 max-w-[calc(100%-1rem)] -translate-x-1/2 truncate rounded-full border border-[var(--gold-bright)]/45 bg-[#0a1814] px-4 py-1 text-center text-xs font-bold text-white uppercase shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition duration-300 group-hover/facility:border-[var(--gold)] group-hover/facility:bg-[var(--gold)] group-hover/facility:text-[#07110f]"
                          style={{ top: "-15px" }}
                        >
                          {title as string}
                        </h3>
                        <p className="text-center text-[10px] leading-4 text-white/58 transition-colors duration-300 group-hover/facility:text-white/70">
                          {desc as string}
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </div>
      </section>

      {/* Meet Our Experts Section */}
      <section className="bg-[#f9f3e8] py-12 md:py-16">
        <div className="container-pad grid items-center gap-8 lg:grid-cols-[0.45fr_1.55fr]">
          <Reveal>
            <p className="text-[10px] font-bold tracking-[0.24em] text-[var(--gold)] uppercase">Meet our experts</p>
            <h2 className="font-display mt-3 text-3xl leading-[0.95] text-[#294338] uppercase md:text-4xl">
              The team behind
              <br />
              your smooth drive
            </h2>
            <p className="mt-5 max-w-xs text-xs leading-5 text-black/55">
              Our team of certified and experienced technicians are passionate about cars and committed to delivering the best results.
            </p>
            <Button href="/contact" className="mt-6 gap-2 rounded px-5 py-2 text-[10px] uppercase">
              Our technicians <ArrowRight size={14} />
            </Button>
          </Reveal>
          <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {team.map(([name, role, image]) => (
              <StaggerItem key={name}>
                <div className="group/expert overflow-hidden rounded-[10px] border border-[#d9b26a]/60 bg-[#fffaf0] shadow-[0_10px_25px_rgba(71,54,25,0.08)] transition duration-300 hover:-translate-y-1.5 hover:border-[var(--gold)] hover:shadow-[0_18px_38px_rgba(71,54,25,0.14)]">
                  <div className="relative h-40 overflow-hidden sm:h-48">
                    <Image
                      src={image}
                      alt={name}
                      fill
                      sizes="180px"
                      className="object-cover object-top transition duration-500 group-hover/expert:scale-105"
                    />
                  </div>
                  <div className="px-2 py-3 text-center transition duration-300 group-hover/expert:bg-[#fffbf4]">
                    <strong className="block text-[10px] text-[#294338] transition-colors duration-300 group-hover/expert:text-[var(--gold)]">
                      {name}
                    </strong>
                    <small className="mt-1 block text-[8px] text-black/50">{role}</small>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <BrandsStrip
        eyebrow="Experience across the workshop"
        title="Makes Our Team Knows"
        description="Our technicians work across a wide range of vehicle brands, combining hands-on experience with careful diagnostic process."
      />

      <ServiceDifference
        eyebrow="Products that match our standards"
        title="Workshop brands"
        highlight="we trust"
        description="The parts and products we use are chosen to support the workmanship, reliability and customer care our workshop is built on."
        trustedTitle="Trusted workshop partners"
      />

      <Reviews
        reviews={reviews}
        eyebrow="Built on customer trust"
        title="Stories from people we serve."
        description="Our reputation is shaped by clear advice, careful workmanship and the way customers feel when they drive away."
        variant="split"
      />

      {/* Experience AUS PUNJAB MOTOR difference */}
      <section className="group/cta relative mx-3 my-6 overflow-hidden rounded-[24px] border border-[var(--gold)]/50 bg-[#071411] py-12 text-white shadow-[0_24px_60px_rgba(7,20,17,0.28)] transition duration-500 hover:border-[var(--gold)] hover:shadow-[0_28px_70px_rgba(7,20,17,0.38)] md:mx-5 md:py-16">
        <Image
          src="https://images.unsplash.com/photo-1542282088-fe8426682b8f?auto=format&fit=crop&w=2400&q=95"
          alt={`Vehicle ready for premium ${name} service`}
          fill
          sizes="100vw"
          className="object-cover object-center opacity-90 transition duration-1000 group-hover/cta:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071411]/92 via-[#071411]/55 to-black/20" />
        <div className="container-pad relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl rounded-2xl border border-white/10 bg-black/35 p-6 backdrop-blur-md md:p-8">
            <p className="text-[11px] font-bold tracking-[0.25em] text-[var(--gold)] uppercase">Experience the {name} difference</p>
            <h2 className="font-display mt-3 text-3xl leading-[0.98] text-white uppercase md:text-5xl">
              Premium care, <span className="text-[var(--gold)]">ready for the road.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/85">
              Trusted by thousands of car owners for quality, reliability and honest service.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              href="/book"
              className="gap-2 rounded-full bg-[var(--gold)] px-7 py-3.5 text-xs font-black text-white uppercase shadow-[0_12px_30px_rgba(255,112,0,0.4)] transition hover:-translate-y-0.5 hover:bg-[#e05e00]"
            >
              Book a service <CalendarCheck size={15} />
            </Button>
            <Button
              href="/contact"
              variant="glass"
              className="gap-2 rounded-full border-2 border-white/60 bg-black/30 px-7 py-3.5 text-xs font-bold text-white uppercase backdrop-blur-md transition hover:border-white hover:bg-white/15"
            >
              Contact us <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
