import Image from "next/image";
import { ArrowRight, ArrowUpRight, Clock, Users, BadgeCheck, Wrench, Zap, ShieldCheck, Gauge, Cog, Fan } from "lucide-react";
import type { Service } from "@/types/content";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { formatCurrency } from "@/lib/utils";
import { getWorkshopProfile } from "@/lib/settings/dal";

const features = [
  { icon: Users, label: "Qualified Technicians" },
  { icon: ShieldCheck, label: "Genuine Quality Parts" },
  { icon: BadgeCheck, label: "Transparent Pricing" },
  { icon: Gauge, label: "Modern Equipment" },
  { icon: Users, label: "Customer Satisfaction" }
];

export async function ServiceOverview({ services }: { services: Service[] }) {
  const { name } = await getWorkshopProfile();
  const icons = [Wrench, ShieldCheck, Gauge, Cog, Fan, Zap];

  return (
    <section className="section-pad bg-gradient-to-b from-[#f9f5ed] to-[#f5f0e8] pt-16 pb-20 md:pt-20">
      <div className="container-pad relative">
        {/* Header */}
        <div className="mb-16 text-center">
          <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Our Services</p>
          <h2 className="font-display mt-4 text-5xl leading-[0.95] tracking-[-0.04em] text-balance uppercase md:text-6xl">
            Complete Care For <span className="text-[var(--gold)]">Your Vehicle</span>
          </h2>
          <p className="mt-5 text-lg text-black/65">
            Professional automotive services using advanced equipment and industry best practices.
          </p>
        </div>

        {/* Service Cards Grid */}
        <Stagger className="mb-16 mt-6 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => {
            const Icon = icons[index % icons.length];

            return (
              <StaggerItem key={service.slug}>
                <article className="group relative flex h-full flex-col rounded-[24px] border border-[rgba(201,148,35,0.4)] shadow-[0_16px_48px_rgba(52,34,10,0.12)] transition duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/70 hover:shadow-[0_30px_86px_rgba(52,34,10,0.22)]">
                  {/* Top-Center Floating Icon Circle */}
                  <span
                    className="absolute left-1/2 z-20 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[var(--gold)] bg-[var(--charcoal)] text-[var(--gold)] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition duration-300 group-hover:scale-110 group-hover:bg-[var(--gold)] group-hover:text-[var(--charcoal)] group-hover:shadow-[0_0_34px_rgba(201,148,35,0.35)]"
                    style={{ top: "-24px" }}
                  >
                    <Icon size={22} />
                  </span>

                  {/* Image Container */}
                  <div className="relative aspect-video overflow-hidden rounded-t-[23px] bg-[#1a2f2a]">
                    <Image
                      src={service.image}
                      alt={`${service.title} at ${name}`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-700 group-hover:scale-110"
                    />
                    {/* Dark overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  </div>

                  {/* Content */}
                  <div
                    className="relative flex-1 rounded-b-[23px] bg-gradient-to-b from-[#f5f0e8] to-[#ede6dd] px-6 pb-6 transition duration-500 group-hover:from-[#10251f] group-hover:to-[#0a1814]"
                    style={{ paddingTop: "2.25rem" }}
                  >
                    <h3
                      className="absolute left-1/2 z-10 max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-[rgba(201,148,35,0.45)] bg-[#f5f0e8] px-5 py-2 text-center text-sm font-bold tracking-[-0.01em] text-[var(--charcoal)] uppercase shadow-[0_8px_20px_rgba(52,34,10,0.12)] transition duration-300 group-hover:border-[var(--gold)] group-hover:bg-[var(--gold)] group-hover:text-[var(--charcoal)] group-hover:shadow-[0_10px_28px_rgba(255,112,0,0.3)] sm:text-base"
                      style={{ top: "-20px" }}
                    >
                      {service.title}
                    </h3>
                    <p className="text-sm leading-6 text-black/68 transition duration-500 group-hover:text-white/85">{service.description}</p>

                    <div className="mt-5 flex items-center justify-between border-t border-[rgba(201,148,35,0.2)] pt-4 text-xs font-bold transition duration-500 group-hover:border-white/15">
                      <span className="text-[var(--gold)]">From {formatCurrency(service.priceFrom)}</span>
                      <span className="inline-flex items-center gap-1 text-black/60 transition duration-500 group-hover:text-white/75">
                        <Clock size={14} /> {service.duration}
                      </span>
                    </div>

                    <a
                      href={`/services/${service.slug}`}
                      className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.1em] text-[var(--gold)] uppercase transition duration-300 hover:gap-3 group-hover:text-white"
                    >
                      Learn more <ArrowRight size={14} />
                    </a>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* Feature Badges */}
        <div className="flex flex-wrap items-center justify-center gap-6 rounded-[20px] border border-[rgba(201,148,35,0.25)] bg-white/50 px-6 py-8 backdrop-blur-sm transition duration-500 hover:border-[var(--gold)]/55 hover:bg-white/68 hover:shadow-[0_22px_60px_rgba(77,50,10,0.12)] md:gap-8">
          {features.map(({ icon: FeatureIcon, label }) => (
            <div
              key={label}
              className="group/badge flex flex-col items-center gap-2 text-center transition duration-300 hover:-translate-y-1"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5ebd4] transition duration-300 group-hover/badge:scale-110 group-hover/badge:bg-[var(--gold)]">
                <FeatureIcon size={20} className="text-[var(--gold)] transition duration-300 group-hover/badge:text-[var(--charcoal)]" />
              </div>
              <p className="text-[11px] font-bold tracking-[0.08em] text-[var(--charcoal)] uppercase">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
