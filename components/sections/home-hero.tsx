import { ArrowRight, BadgeCheck, Gauge, ShieldCheck, Sparkles, UsersRound, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { LaunchOfferCard } from "@/components/sections/launch-offer-card";

const trustPoints = [
  ["Qualified technicians", UsersRound],
  ["Genuine quality parts", ShieldCheck],
  ["Transparent pricing", BadgeCheck],
  ["Customer satisfaction", Sparkles]
] as const;

const tickerItems = [
  <>
    DEALER-LEVEL DIAGNOSTICS <i className="not-italic text-white/40">•</i>{" "}
    <strong className="text-lg text-[var(--gold)]">GENUINE PARTS</strong>{" "}
    <i className="not-italic text-white/40">•</i> BOOK ONLINE IN SECONDS <i className="not-italic text-white/40">→</i>
  </>,
  <>
    PREMIUM SERVICE <i className="not-italic text-white/40">•</i> EXPERT WORKMANSHIP <i className="not-italic text-white/40">•</i>{" "}
    TRANSPARENT PRICING <i className="not-italic text-white/40">→</i>
  </>
];
const tickerLoop = [...tickerItems, ...tickerItems, ...tickerItems];

const stats = [
  { value: "10+", label: "Years Experience", icon: Wrench },
  { value: "5000+", label: "Happy Customers", icon: UsersRound },
  { value: "", label: "Expert Technicians", icon: Gauge },
  { value: "100%", label: "Satisfaction Guaranteed", icon: ShieldCheck }
];

export function HomeHero() {
  return (
    <section
      className="group relative overflow-hidden text-white"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(20,50,45,0.75), rgba(15,35,30,0.8)), url('https://images.unsplash.com/photo-1727893119356-1702fe921cf9?q=80&w=1450&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed"
      }}
    >
      {/* Top Workshop Promise Strip (positioned right below fixed Navbar) */}
      <div className="relative z-20 pt-[72px] md:pt-[114px]">
        <div className="border-y border-[rgba(255,112,0,0.25)] bg-[#06110fe8] backdrop-blur-xl">
          <div className="flex items-stretch overflow-hidden">
            <div className="hidden shrink-0 items-center gap-2 border-r border-white/10 px-6 text-[10px] font-black tracking-[0.2em] text-[var(--gold-bright)] uppercase sm:flex">
              ✦ Workshop promise
            </div>
            <div className="brand-marquee relative flex-1 overflow-hidden py-3" style={{ ["--brand-marquee-duration" as string]: "18s" }}>
              <div className="brand-marquee-track flex w-max items-center">
                {tickerLoop.map((item, index) => (
                  <span key={index} className="shrink-0 px-8 text-xs font-extrabold whitespace-nowrap text-white uppercase sm:text-sm">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-pad relative px-[4%] pt-12 pb-28 md:px-[6%] md:pt-16 lg:px-[7%] md:pb-36">
        <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
          {/* Left content */}
          <div className="relative z-10">
            <Reveal>
              <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Premium Automotive Service</p>
              <h1 className="font-display mt-6 max-w-[600px] text-5xl leading-[0.9] tracking-[-0.04em] uppercase md:text-6xl lg:text-7xl">
                Expert Care
                <br />
                For Every
                <br />
                <span className="text-[var(--gold)]">Drive</span>
              </h1>
              <p className="mt-8 max-w-[520px] text-base leading-7 text-white/85 md:text-lg">
                Premium car servicing and repairs with honest advice, transparent pricing and exceptional workmanship.
              </p>
            </Reveal>

            {/* CTA Buttons */}
            <Reveal delay={0.12} className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Button
                href="/book"
                className="gap-2 rounded-full bg-[var(--gold)] px-8 py-3 text-base font-bold text-white uppercase shadow-[0_12px_30px_rgba(255,112,0,0.35)] hover:bg-[#e05e00]"
              >
                Book a service <ArrowRight size={18} />
              </Button>
              <Button
                href="/services"
                className="gap-2 rounded-full border-2 border-white bg-transparent px-8 py-3 text-base font-bold text-white uppercase hover:bg-white/10"
              >
                Explore services <ArrowRight size={18} />
              </Button>
            </Reveal>
          </div>

          {/* Right offer card */}
          <Reveal delay={0.1} className="relative flex justify-end">
            <div className="relative w-full max-w-[400px]">
              <LaunchOfferCard />
            </div>
          </Reveal>
        </div>
      </div>

      {/* Stats Section - Straddling Bottom Border */}
      <div className="relative border-t border-[rgba(255,112,0,0.2)] bg-[#030907]/95 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <div className="container-pad relative z-20 grid gap-6 pb-8 md:grid-cols-2 md:pb-10 xl:grid-cols-4" style={{ marginTop: "-44px" }}>
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Reveal
                key={stat.label}
                className="group/stat relative flex items-center gap-5 rounded-[20px] border border-white/5 bg-white/[0.02] p-5 transition-all duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/40 hover:bg-[#0a1f18] hover:shadow-[0_20px_40px_rgba(255,112,0,0.12)]"
              >
                {/* Subtle top glow on hover */}
                <span className="absolute inset-x-8 top-0 h-[2px] bg-[linear-gradient(90deg,transparent,var(--gold),transparent)] opacity-0 transition duration-500 group-hover/stat:opacity-100" />

                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[14px] border border-[var(--gold)]/30 bg-[var(--gold)]/10 shadow-[inset_0_0_20px_rgba(255,112,0,0.05)] transition-all duration-500 group-hover/stat:scale-110 group-hover/stat:border-[var(--gold)] group-hover/stat:bg-[var(--gold)]/20 group-hover/stat:shadow-[0_0_30px_rgba(255,112,0,0.3)]">
                  <Icon
                    size={26}
                    className="text-[var(--gold)] drop-shadow-[0_2px_10px_rgba(255,112,0,0.5)] transition-all duration-500 group-hover/stat:scale-110 group-hover/stat:-rotate-6"
                  />
                </div>
                <div>
                  {stat.value ? (
                    <>
                      <p className="text-3xl font-black tracking-[-0.02em] text-white transition duration-500 group-hover/stat:text-[var(--gold)] md:text-4xl">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-[11px] font-bold tracking-[0.15em] text-white/60 uppercase transition duration-500 group-hover/stat:text-white/90">
                        {stat.label}
                      </p>
                    </>
                  ) : (
                    <p className="text-xl font-black tracking-[-0.01em] text-white uppercase transition duration-500 group-hover/stat:text-[var(--gold)] md:text-2xl">
                      {stat.label}
                    </p>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
