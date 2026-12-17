import { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Cpu,
  Droplet,
  Gauge,
  Hammer,
  HeartHandshake,
  Play,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wind,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { BrandsStrip } from "@/components/sections/brands-strip";
import { ServiceDifference } from "@/components/sections/service-difference";
import { Reviews } from "@/components/sections/reviews";
import { getReviews } from "@/lib/api/review-service";
import { getAllServices } from "@/lib/api/services-service";
import { getWorkshopProfile } from "@/lib/settings/dal";
import { pageSocialMetadata } from "@/lib/seo";

const categoryIcon: Record<string, typeof CalendarDays> = {
  Maintenance: CalendarDays,
  Inspection: Gauge,
  Safety: Shield,
  Comfort: Wind,
  "Ride Control": Droplet,
  Electrical: Zap
};

const PAGE_DESCRIPTION =
  "Explore our comprehensive automotive services including maintenance, repairs, diagnostics, and more at AUSPUNJAB MOTOR WORKS.";

export const metadata: Metadata = {
  title: "Services",
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/services"
  },
  ...pageSocialMetadata("Services | AUSPUNJAB MOTOR WORKS", PAGE_DESCRIPTION, "/services")
};

const heroImages = {
  main: "https://images.unsplash.com/photo-1632733711679-529326f6db12?q=80&w=1200&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  engine:
    "https://images.unsplash.com/photo-1597766353939-9d782bde7a2f?q=80&w=700&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  brake:
    "https://images.unsplash.com/photo-1656232976683-7b688560e427?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  cta: "https://images.unsplash.com/photo-1727893119356-1702fe921cf9?q=80&w=1450&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
};

const heroTrust = [
  {
    icon: ShieldCheck,
    title: "Expert Technicians",
    text: "Highly skilled professionals"
  },
  {
    icon: Cpu,
    title: "Quality Parts",
    text: "Genuine & reliable parts"
  },
  {
    icon: Clock3,
    title: "Timely Service",
    text: "On-time, every time"
  }
];

const guaranteeItems = [
  {
    icon: ShieldCheck,
    title: "Quality Assurance",
    text: "Every service is performed to the highest industry standards."
  },
  {
    icon: BadgeCheck,
    title: "Warranty Protection",
    text: "All our work comes with comprehensive warranty coverage."
  },
  {
    icon: ClipboardCheck,
    title: "Transparent Pricing",
    text: "Upfront quotes with no hidden charges."
  },
  {
    icon: HeartHandshake,
    title: "Customer Satisfaction",
    text: "Your satisfaction is our top priority always."
  }
];

const ctaPoints = [
  {
    icon: ShieldCheck,
    title: "Quick & Easy Booking",
    text: "Book your appointment online in minutes."
  },
  {
    icon: Sparkles,
    title: "Trusted by Customers",
    text: "Hundreds of happy customers and counting."
  },
  {
    icon: Trophy,
    title: "Top Rated Service",
    text: "We deliver quality service you can rely on."
  }
];

const processSteps = [
  {
    icon: CalendarDays,
    step: "01",
    title: "Choose Your Service",
    text: "Pick the care package your vehicle needs and share a few quick details."
  },
  {
    icon: ClipboardCheck,
    step: "02",
    title: "Precision Inspection",
    text: "Our technicians check the vehicle and confirm the work before starting."
  },
  {
    icon: Cpu,
    step: "03",
    title: "Expert Workshop Care",
    text: "We service, diagnose and repair using trusted parts and clean workmanship."
  },
  {
    icon: ShieldCheck,
    step: "04",
    title: "Quality Handover",
    text: "You receive clear updates, final checks and guidance for your next service."
  }
];

export default async function ServicesPage() {
  const [reviews, services, { name }] = await Promise.all([getReviews(), getAllServices(), getWorkshopProfile()]);

  return (
    <main className="overflow-hidden bg-[#fffaf3] pt-[118px] md:pt-[126px]">
      <section className="group relative overflow-hidden bg-[linear-gradient(118deg,#fffaf4_0%,#fff3e7_50%,#f6eee3_100%)] pt-14 pb-20 md:pt-20 md:pb-28">
        <div className="absolute inset-0 opacity-70 [background:radial-gradient(circle_at_18%_12%,rgba(255,112,0,0.16),transparent_28%),radial-gradient(circle_at_80%_42%,rgba(16,37,31,0.1),transparent_30%)]" />
        <div className="absolute top-24 left-1/2 hidden h-[520px] w-[520px] -translate-x-1/2 rounded-full border border-[rgba(255,112,0,0.16)] lg:block" />
        <div className="absolute top-32 right-0 hidden h-80 w-80 rounded-full border border-dashed border-[rgba(255,112,0,0.22)] transition duration-700 group-hover:rotate-12 lg:block" />
        <div className="container-pad relative">
          <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr]">
            <Reveal>
              <div className="max-w-3xl">
                <p className="inline-flex items-center gap-3 text-[11px] font-black tracking-[0.24em] text-[var(--gold)] uppercase">
                  <span className="h-px w-8 bg-[var(--gold)]" />
                  Our Services
                  <span className="h-px w-8 bg-[var(--gold)]" />
                </p>
                <h1 className="font-display mt-6 max-w-[780px] text-5xl leading-[0.92] font-black text-[#271d18] uppercase md:text-7xl lg:text-[70px]">
                  Complete Automotive <span className="text-[var(--gold)]">Care Solutions</span>
                </h1>
                <p className="mt-7 max-w-2xl text-base leading-8 text-black/65 md:text-lg">
                  From routine maintenance to complex repairs, we provide comprehensive automotive services backed by expertise, premium
                  parts and honest advice.
                </p>

                <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Button
                    href="#service-grid"
                    className="group/btn gap-3 bg-[var(--gold)] px-8 py-4 text-xs font-black tracking-[0.08em] text-white uppercase shadow-[0_18px_44px_rgba(255,112,0,0.28)] hover:bg-[#e05e00]"
                  >
                    Explore Our Services
                    <ArrowRight size={18} className="transition duration-300 group-hover/btn:translate-x-1" />
                  </Button>
                  <Button
                    href="/book"
                    variant="cream"
                    className="gap-3 border border-[rgba(255,112,0,0.18)] bg-white/70 px-6 py-4 text-xs font-black tracking-[0.08em] text-[#271d18] uppercase shadow-[0_16px_40px_rgba(50,32,14,0.08)] hover:bg-white"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(255,112,0,0.12)] text-[var(--gold)]">
                      <Play size={16} fill="currentColor" />
                    </span>
                    Book Appointment
                  </Button>
                </div>

                <div className="mt-16 grid gap-4 sm:grid-cols-3">
                  {heroTrust.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="group/trust relative isolate flex min-h-[92px] items-center gap-3 overflow-hidden rounded-xl border border-white/80 bg-white/58 p-3 shadow-[0_16px_38px_rgba(50,32,14,0.07)] backdrop-blur-md transition duration-500 hover:-translate-y-2 hover:border-[rgba(255,112,0,0.35)] hover:bg-white hover:shadow-[0_24px_54px_rgba(255,112,0,0.16)]"
                      >
                        <span className="absolute inset-x-3 bottom-0 h-[3px] origin-left scale-x-0 rounded-full bg-[var(--gold)] transition duration-500 group-hover/trust:scale-x-100" />
                        <span className="absolute -top-10 -right-10 -z-10 h-24 w-24 rounded-full bg-[rgba(255,112,0,0.12)] opacity-0 blur-xl transition duration-500 group-hover/trust:opacity-100" />
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[rgba(255,112,0,0.18)] bg-white text-[var(--gold)] shadow-[0_14px_34px_rgba(255,112,0,0.12)] transition duration-500 group-hover/trust:-translate-y-1 group-hover/trust:rotate-3 group-hover/trust:border-[var(--gold)] group-hover/trust:bg-[var(--gold)] group-hover/trust:text-white group-hover/trust:shadow-[0_18px_38px_rgba(255,112,0,0.26)]">
                          <Icon size={21} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs leading-snug font-black tracking-[0.04em] text-[#271d18] uppercase transition duration-300 group-hover/trust:text-[var(--gold)]">
                            {item.title}
                          </span>
                          <span className="mt-1 block text-[11px] leading-5 text-black/55 transition duration-300 group-hover/trust:text-black/70">
                            {item.text}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.12} className="relative min-h-[430px] lg:min-h-[640px]">
              <div className="absolute top-0 right-0 h-[74%] w-[78%] overflow-hidden rounded-tl-[30px] rounded-tr-[36px] rounded-bl-[92px] shadow-[0_34px_90px_rgba(30,20,12,0.2)] transition duration-700 hover:-translate-y-2 hover:shadow-[0_44px_110px_rgba(30,20,12,0.28)]">
                <Image
                  src={heroImages.main}
                  alt="Technician servicing a vehicle"
                  fill
                  priority
                  sizes="(min-width: 1024px) 48vw, 78vw"
                  className="object-cover transition duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10" />
              </div>

              <div className="animate-float absolute top-[6%] left-[6%] h-[150px] w-[210px] overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[0_22px_55px_rgba(33,23,13,0.18)] md:h-[180px] md:w-[250px]">
                <Image src={heroImages.engine} alt="Engine diagnostic work" fill sizes="250px" className="object-cover" />
              </div>

              <div className="animate-float-delayed absolute bottom-[12%] left-0 h-[180px] w-[290px] overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[0_22px_55px_rgba(33,23,13,0.18)] md:h-[220px] md:w-[360px]">
                <Image src={heroImages.brake} alt="Brake system inspection" fill sizes="360px" className="object-cover" />
              </div>

              <div className="animate-float-slow absolute right-[18%] bottom-[27%] flex h-28 w-28 items-center justify-center rounded-full bg-[var(--gold)] text-center text-white shadow-[0_20px_45px_rgba(255,112,0,0.38)] ring-[10px] ring-white/75">
                <span>
                  <span className="block text-4xl leading-none font-black">15+</span>
                  <span className="mt-1 block text-[9px] leading-tight font-black tracking-[0.12em] uppercase">Years of Excellence</span>
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="service-grid" className="relative overflow-hidden bg-[#070b0d] py-20 text-white md:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_8%,rgba(255,112,0,0.2),transparent_28%),radial-gradient(circle_at_92%_12%,rgba(255,112,0,0.12),transparent_26%),linear-gradient(180deg,#080807_0%,#130d08_48%,#070b0d_100%)]" />
        <div className="absolute inset-0 opacity-20 [background:repeating-linear-gradient(135deg,rgba(255,112,0,0.16)_0_1px,transparent_1px_24px)]" />
        <div className="font-display absolute inset-x-0 top-8 h-56 text-center text-[100px] leading-none font-black text-white/[0.035] uppercase md:text-[170px]">
          Services
        </div>
        <div className="container-pad relative">
          <Reveal className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-5 text-[12px] font-black tracking-[0.3em] text-[var(--gold)] uppercase">
              <span className="h-px w-14 bg-gradient-to-r from-transparent via-[var(--gold)] to-[var(--gold)]" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[var(--gold)]" />
              What We Do
              <span className="h-1.5 w-1.5 rotate-45 bg-[var(--gold)]" />
              <span className="h-px w-14 bg-gradient-to-l from-transparent via-[var(--gold)] to-[var(--gold)]" />
            </p>
            <div className="relative mx-auto mt-5 max-w-5xl">
              <span className="absolute top-1/2 left-0 hidden h-20 w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-[var(--gold)] to-transparent md:block" />
              <span className="absolute top-1/2 right-0 hidden h-20 w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-[var(--gold)] to-transparent md:block" />
              <h2 className="font-display text-5xl leading-[0.95] font-black text-white uppercase drop-shadow-[0_14px_34px_rgba(0,0,0,0.35)] md:text-7xl">
                Luxury <span className="text-[var(--gold)]">Service</span> Menu
              </h2>
            </div>
            <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-white/72">
              A curated range of workshop services performed with precision, transparency and premium workmanship.
            </p>
          </Reveal>

          <Stagger className="mt-16 grid gap-x-6 gap-y-12 md:grid-cols-2 xl:grid-cols-4">
            {services.map((service) => {
              const Icon = categoryIcon[service.category] ?? Hammer;
              return (
                <StaggerItem key={service.slug} className="h-full">
                  <article className="holographic-card group/card relative isolate flex h-[470px] rounded-[14px] border border-[rgba(255,112,0,0.32)] bg-[#0b0b09] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.35)] transition duration-700 sm:h-[455px] xl:h-[470px]">
                    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[13px]">
                      <Image
                        src={service.image}
                        alt={service.title}
                        fill
                        sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw"
                        className="object-cover opacity-82 transition duration-1000 group-hover/card:scale-105 group-hover/card:opacity-100"
                      />
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.1)_0%,rgba(0,0,0,0.36)_38%,rgba(0,0,0,0.86)_100%)]" />
                      <div className="absolute inset-0 opacity-0 transition duration-700 [background:radial-gradient(circle_at_18%_16%,rgba(255,112,0,0.24),transparent_30%)] group-hover/card:opacity-100" />
                      <span className="absolute right-0 bottom-0 h-36 w-36 translate-x-12 translate-y-12 rotate-45 border-l border-[rgba(255,112,0,0.32)] transition duration-700 group-hover/card:translate-x-7 group-hover/card:translate-y-7 group-hover/card:border-[rgba(255,112,0,0.75)]" />
                      <span className="absolute top-0 -left-1/2 z-20 h-full w-1/2 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-1000 group-hover/card:left-full group-hover/card:opacity-100" />
                    </div>

                    {/* Top-Center Floating Icon */}
                    <div
                      className="absolute left-1/2 z-30 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[var(--gold)]/70 bg-white text-[var(--gold)] shadow-[0_18px_42px_rgba(0,0,0,0.35)] transition duration-700 group-hover/card:-translate-y-1 group-hover/card:scale-110 group-hover/card:rotate-6 group-hover/card:bg-[var(--gold)] group-hover/card:text-white"
                      style={{ top: "-28px" }}
                    >
                      <span className="absolute inset-[-6px] rounded-full border border-[rgba(255,112,0,0.25)] opacity-0 transition duration-700 group-hover/card:scale-125 group-hover/card:opacity-100" />
                      <Icon size={25} className="relative transition duration-700 group-hover/card:scale-110" />
                    </div>

                    <div className="relative z-10 flex min-h-full w-full flex-col">
                      <div className="mt-auto pt-16">
                        <h3 className="font-display text-3xl leading-tight font-black text-white">{service.title}</h3>
                        <span className="mt-3 block h-[2px] w-10 bg-[var(--gold)] transition duration-500 group-hover/card:w-20" />
                        <ul className="mt-5 space-y-2.5">
                          {service.inclusions.map((feature) => (
                            <li
                              key={feature}
                              className="flex items-start gap-3 text-sm leading-5 text-white/72 transition duration-300 group-hover/card:text-white/92"
                            >
                              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[var(--gold)]" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                        <Button
                          href="/book"
                          variant="glass"
                          className="group/link mt-6 gap-3 rounded-md border-[rgba(255,112,0,0.56)] bg-black/18 px-5 py-3 text-[11px] font-black tracking-[0.12em] text-[var(--gold)] uppercase shadow-none hover:border-[var(--gold)] hover:bg-[var(--gold)] hover:text-white"
                        >
                          Book Service
                          <ArrowRight size={15} className="transition duration-300 group-hover/link:translate-x-1" />
                        </Button>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </Stagger>

          <Reveal className="mt-8">
            <div className="grid overflow-hidden rounded-[16px] border border-white/70 bg-[#fff7ec] shadow-[0_22px_70px_rgba(0,0,0,0.3)] md:grid-cols-2 xl:grid-cols-4">
              {guaranteeItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="liquid-morph-element group/bar relative isolate flex items-center gap-5 overflow-hidden border border-transparent p-6 text-[#271d18]"
                  >
                    <span className="absolute top-1/2 right-0 z-20 hidden h-16 w-px -translate-y-1/2 bg-black/14 transition duration-500 group-hover/bar:opacity-0 xl:block" />
                    <span className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-[var(--gold)] shadow-[0_14px_36px_rgba(255,112,0,0.13)] ring-1 ring-[rgba(255,112,0,0.16)] transition duration-500 group-hover/bar:-translate-y-1 group-hover/bar:bg-[var(--gold)] group-hover/bar:text-white group-hover/bar:shadow-[0_20px_44px_rgba(255,112,0,0.26)]">
                      <Icon size={27} />
                    </span>
                    <span className="relative z-10">
                      <span className="block text-xs font-black tracking-[0.08em] uppercase">{item.title}</span>
                      <span className="mt-2 block text-sm leading-6 text-black/62">{item.text}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#fffaf3] py-20 md:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_0%,rgba(255,112,0,0.12),transparent_30%),radial-gradient(circle_at_90%_30%,rgba(16,37,31,0.08),transparent_28%)]" />
        <div className="container-pad relative">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-3 text-[11px] font-black tracking-[0.24em] text-[var(--gold)] uppercase">
              <span className="h-px w-9 bg-[var(--gold)]" />
              Premium Process
              <span className="h-px w-9 bg-[var(--gold)]" />
            </p>
            <h2 className="font-display mt-5 text-4xl leading-tight font-black text-[#271d18] uppercase md:text-6xl">
              Service Crafted Around Your Car
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-black/62">
              A smoother workshop experience from booking to handover, with clear communication at every step.
            </p>
          </Reveal>

          <Stagger className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {processSteps.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.title} className="h-full">
                  <article className="group/process relative isolate h-full overflow-hidden rounded-[22px] border border-black/[0.06] bg-white/86 p-7 shadow-[0_20px_60px_rgba(48,32,14,0.08)] backdrop-blur-sm transition duration-500 hover:-translate-y-3 hover:border-[rgba(255,112,0,0.38)] hover:bg-white hover:shadow-[0_30px_80px_rgba(255,112,0,0.14)]">
                    <span className="font-display absolute top-5 right-5 text-7xl leading-none font-black text-[#271d18]/[0.045] transition duration-500 group-hover/process:text-[var(--gold)]/10">
                      {item.step}
                    </span>
                    <span className="absolute inset-x-8 bottom-0 h-[3px] scale-x-0 rounded-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent transition duration-500 group-hover/process:scale-x-100" />
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--gold)] text-white shadow-[0_18px_42px_rgba(255,112,0,0.24)] transition duration-500 group-hover/process:-translate-y-1 group-hover/process:scale-110 group-hover/process:rotate-6">
                      <Icon size={27} />
                    </div>
                    <h3 className="relative mt-8 text-2xl leading-tight font-black text-[#271d18]">{item.title}</h3>
                    <p className="relative mt-4 text-sm leading-7 text-black/62">{item.text}</p>
                  </article>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <BrandsStrip
        eyebrow="Specialist support across makes"
        title="Vehicle Brands We Service"
        description="From European luxury cars to everyday family vehicles, our workshop is ready with the tools and know-how each make deserves."
      />

      <ServiceDifference
        eyebrow="Parts selected for service work"
        title="Reliable parts brands"
        highlight="behind every job"
        description="We choose trusted filters, oils, batteries, lighting, brake parts and components to keep your service dependable after handover."
        trustedTitle="Service parts partners"
      />

      <Reviews
        reviews={reviews}
        eyebrow="Service experiences"
        title="Drivers trust our workshop care."
        description={`Real feedback from customers who booked diagnostics, servicing and repair work with ${name}.`}
        variant="dark"
      />

      <section className="bg-[#fffaf3] pb-20">
        <div className="container-pad">
          <Reveal>
            <div className="group/cta relative overflow-hidden rounded-[28px] bg-[#f1ede7] shadow-[0_28px_90px_rgba(40,28,16,0.12)]">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,112,0,0.14),transparent_30%),linear-gradient(90deg,#fff7ec_0%,rgba(255,247,236,0.84)_48%,rgba(255,247,236,0)_78%)]" />
              <div className="absolute top-0 right-0 bottom-0 hidden w-[46%] overflow-hidden lg:block">
                <Image
                  src={heroImages.cta}
                  alt="Friendly automotive technician"
                  fill
                  sizes="46vw"
                  className="object-cover object-center transition duration-700 group-hover/cta:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#f1ede7] via-transparent to-transparent" />
              </div>

              <div className="relative grid gap-10 p-8 md:p-14 lg:grid-cols-[0.7fr_0.8fr] lg:p-16">
                <div>
                  <h2 className="font-display text-4xl leading-tight font-black text-[#271d18] uppercase md:text-5xl">
                    Ready for <span className="block text-[var(--gold)]">Expert Service?</span>
                  </h2>
                  <p className="mt-6 max-w-md text-base leading-7 text-black/62">
                    Schedule your service today and experience the {name} difference.
                  </p>
                  <Button
                    href="/book"
                    className="mt-8 gap-3 bg-[var(--gold)] px-7 py-4 text-xs font-black tracking-[0.08em] text-white uppercase hover:bg-[#e05e00]"
                  >
                    Book Your Service
                    <ArrowRight size={18} />
                  </Button>
                </div>

                <div className="grid gap-5 lg:max-w-[360px]">
                  {ctaPoints.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="group/point flex items-start gap-4 rounded-2xl p-3 transition duration-300 hover:bg-white/60"
                      >
                        <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white text-[var(--gold)] shadow-[0_14px_34px_rgba(255,112,0,0.12)] transition duration-300 group-hover/point:-translate-y-1 group-hover/point:bg-[var(--gold)] group-hover/point:text-white">
                          <Icon size={22} />
                        </span>
                        <span>
                          <span className="block text-sm font-black text-[#271d18]">{item.title}</span>
                          <span className="mt-1 block text-sm leading-6 text-black/58">{item.text}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
