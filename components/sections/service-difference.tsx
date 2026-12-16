import Image from "next/image";
import { Award, BadgeCheck, Gauge, Settings, ShieldCheck, Sparkles, ThumbsUp } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";

const brands = [
  { name: "Century", logo: "/images/brands/century.svg" },
  { name: "Philips", logo: "/images/brands/philips.svg" },
  { name: "Penrite", logo: "/images/brands/penrite.svg" },
  { name: "Bosch", logo: "/images/brands/bosch.svg" },
  { name: "Sakura", logo: "/images/brands/sakura.svg" },
  { name: "ACDelco", logo: "/images/brands/acdelco.svg" },
  { name: "Denso", logo: "/images/brands/denso.svg" },
  { name: "ADR", logo: "/images/brands/adr.svg" },
  { name: "Ryco", logo: "/images/brands/ryco.svg" },
  { name: "Bendix", logo: "/images/brands/bendix.svg" }
];

const brandLoop = [...brands, ...brands];

const productValues = [
  {
    title: "Genuine quality",
    text: "Reliable parts selected for everyday confidence.",
    icon: ShieldCheck
  },
  {
    title: "Superior performance",
    text: "Engineered for smooth, consistent operation.",
    icon: Award
  },
  {
    title: "Long lasting",
    text: "Built to support maximum durability.",
    icon: BadgeCheck
  },
  {
    title: "Safe & reliable",
    text: "Checked for safety and peace of mind.",
    icon: Settings
  },
  {
    title: "Trusted worldwide",
    text: "Brands trusted by drivers globally.",
    icon: ThumbsUp
  }
];

type ServiceDifferenceProps = {
  eyebrow?: string;
  title?: string;
  highlight?: string;
  description?: string;
  trustedTitle?: string;
};

export function ServiceDifference({
  eyebrow = "Quality you can trust",
  title = "Top-quality parts & products",
  highlight = "we use",
  description = "We partner with trusted automotive brands to help your vehicle receive the quality, performance and reliability it deserves.",
  trustedTitle = "Trusted brands"
}: ServiceDifferenceProps) {
  return (
    <section className="group/parts relative overflow-hidden bg-[#efe3d1] py-14 text-[var(--charcoal)] md:py-20">
      <Image
        src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=2100&q=82"
        alt="Premium automotive parts and workshop equipment"
        fill
        sizes="100vw"
        className="object-cover opacity-42 transition duration-[1400ms] ease-out group-hover/parts:scale-105 group-hover/parts:opacity-52"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(246,237,222,0.96),rgba(246,237,222,0.9)_42%,rgba(246,237,222,0.52)_68%,rgba(10,18,16,0.68))]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_47%_8%,rgba(255,255,255,0.86),transparent_30%),radial-gradient(circle_at_95%_50%,rgba(228,178,74,0.18),transparent_28%)] transition duration-500 group-hover/parts:opacity-80" />
      <div className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(150deg,rgba(201,148,35,0.14)_0_1px,transparent_1px_24px)]" />

      <div className="relative mx-auto w-full px-4 md:px-6">
        <Reveal className="mx-auto max-w-4xl text-center">
          <div className="group/badge mx-auto inline-flex items-center gap-4 rounded-full border border-[rgba(201,148,35,0.28)] bg-white/34 px-5 py-2.5 text-[11px] font-black tracking-[0.26em] text-[var(--gold)] uppercase shadow-[0_12px_36px_rgba(74,50,12,0.08)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[var(--gold)] hover:bg-white/58 hover:shadow-[0_18px_46px_rgba(201,148,35,0.18)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--gold)] text-white shadow-[0_10px_24px_rgba(201,148,35,0.28)] transition duration-300 group-hover/badge:scale-105 group-hover/badge:rotate-12">
              <Settings size={20} />
            </span>
            {eyebrow}
          </div>

          <h2 className="font-display mt-7 text-5xl leading-[0.96] text-balance md:text-7xl">
            {title} <span className="text-[var(--gold)]">{highlight}</span>
          </h2>

          <div className="mx-auto mt-7 flex max-w-[380px] items-center gap-4 text-[var(--gold)]">
            <span className="h-px flex-1 bg-[currentColor]" />
            <ShieldCheck size={28} className="transition duration-300 group-hover/parts:scale-110" />
            <span className="h-px flex-1 bg-[currentColor]" />
          </div>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-black/72 md:text-lg">{description}</p>
        </Reveal>

        <div className="group/panel relative mx-auto mt-10 max-w-[1560px] overflow-hidden rounded-[18px] border border-[rgba(201,148,35,0.68)] bg-[rgba(13,32,26,0.9)] p-5 text-white shadow-[0_26px_90px_rgba(42,29,9,0.2)] backdrop-blur-md transition duration-500 hover:-translate-y-1 hover:border-[var(--gold-bright)] hover:shadow-[0_0_34px_rgba(228,178,74,0.18),0_36px_120px_rgba(42,29,9,0.3)] md:p-8">
          <span className="absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,226,146,1),transparent)] opacity-0 transition duration-500 group-hover/panel:opacity-100" />

          <div className="mx-auto mb-6 flex max-w-[430px] items-center justify-center gap-5 text-[var(--gold-bright)]">
            <span className="h-px flex-1 bg-[currentColor]/70" />
            <p className="text-sm font-black tracking-[0.32em] uppercase transition duration-300 group-hover/panel:tracking-[0.36em]">
              {trustedTitle}
            </p>
            <span className="h-px flex-1 bg-[currentColor]/70" />
          </div>

          <Reveal delay={0.1}>
            <div className="brand-marquee relative overflow-hidden py-2">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-[linear-gradient(90deg,rgba(13,32,26,0.98),transparent)]" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-[linear-gradient(270deg,rgba(13,32,26,0.98),transparent)]" />

              <div className="brand-marquee-track flex w-max gap-5">
                {brandLoop.map((brand, index) => (
                  <div
                    key={`${brand.name}-${index}`}
                    className="group/brand relative w-[220px] shrink-0 overflow-hidden rounded-[10px] border border-[rgba(201,148,35,0.46)] bg-[#f7efe3] p-4 text-center text-[var(--charcoal)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_14px_36px_rgba(0,0,0,0.14)] transition duration-300 hover:-translate-y-2 hover:border-[var(--gold-bright)] hover:bg-white hover:shadow-[0_0_24px_rgba(228,178,74,0.24),0_22px_58px_rgba(0,0,0,0.22)] md:w-[245px]"
                  >
                    <span className="absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,226,146,1),transparent)] opacity-0 transition duration-300 group-hover/brand:opacity-100" />
                    <div className="flex min-h-[104px] items-center justify-center rounded-[6px] border border-black/8 bg-white p-3 shadow-[0_10px_24px_rgba(60,42,12,0.08)] transition duration-300 group-hover/brand:scale-[1.03]">
                      <Image
                        src={brand.logo}
                        alt={`${brand.name} logo`}
                        width={180}
                        height={78}
                        className="h-[78px] w-full object-contain"
                      />
                    </div>
                    <p className="mt-4 text-sm font-black tracking-[0.04em] uppercase transition duration-300 group-hover/brand:text-[var(--gold)]">
                      {brand.name}
                    </p>
                    <span className="mx-auto mt-2 block h-px w-8 bg-[var(--gold)] transition duration-300 group-hover/brand:w-14" />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Stagger className="mt-8 grid overflow-hidden rounded-[12px] border border-[rgba(228,178,74,0.42)] bg-[rgba(8,22,18,0.72)] backdrop-blur-md md:grid-cols-5">
            {productValues.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.title}>
                  <div className="group/value relative flex h-full gap-4 border-r border-b border-[rgba(228,178,74,0.22)] p-5 transition duration-300 hover:bg-[rgba(228,178,74,0.1)] md:border-b-0">
                    <span className="absolute inset-y-5 left-0 w-px bg-[var(--gold-bright)] opacity-0 transition duration-300 group-hover/value:opacity-100" />
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--gold-bright)] bg-black/18 text-[var(--gold-bright)] transition duration-300 group-hover/value:scale-105 group-hover/value:rotate-3 group-hover/value:shadow-[0_0_24px_rgba(228,178,74,0.25)]">
                      <Icon size={24} />
                    </div>
                    <div>
                      <h3 className="text-xs font-black tracking-[0.12em] uppercase transition duration-300 group-hover/value:text-[var(--gold-bright)]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-white/70">{item.text}</p>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>

        <div className="pointer-events-none absolute top-16 -left-16 hidden h-[520px] w-[520px] rounded-full border border-[rgba(201,148,35,0.26)] opacity-60 transition duration-700 group-hover/parts:scale-105 lg:block" />
        <Sparkles
          className="absolute top-10 right-8 hidden text-[var(--gold)] opacity-40 transition duration-500 group-hover/parts:rotate-12 group-hover/parts:opacity-75 md:block"
          size={34}
        />
        <Gauge
          className="absolute bottom-8 left-8 hidden text-[var(--gold)] opacity-35 transition duration-500 group-hover/parts:-rotate-12 group-hover/parts:opacity-70 md:block"
          size={38}
        />
      </div>
    </section>
  );
}
