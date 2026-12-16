import Image from "next/image";
import { ArrowRight, BadgeCheck, CalendarCheck, Gauge, Headphones, MessageSquareText, ShieldCheck, Tags, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/reveal";
import { getWorkshopProfile } from "@/lib/settings/dal";

const benefits = [
  {
    title: "Technician-led advice",
    description: "Recommendations are explained clearly before work proceeds.",
    icon: MessageSquareText,
    image:
      "https://images.unsplash.com/photo-1581094488379-6a10d04c0f04?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
  },
  {
    title: "Modern diagnostics",
    description: "Electrical, sensor, and performance issues are traced with care.",
    icon: Gauge,
    image: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=700&q=82"
  },
  {
    title: "Quality parts focus",
    description: "Service choices are matched to your vehicle and driving needs.",
    icon: BadgeCheck,
    image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=82"
  },
  {
    title: "Workshop standards",
    description: "Clean handover, road testing, and documented service notes.",
    icon: Wrench,
    image:
      "https://images.unsplash.com/photo-1767681092416-bccf9410bda4?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
  }
];

const promises = [
  { label: "Transparent pricing", icon: ShieldCheck },
  { label: "No hidden costs", icon: Tags },
  { label: "Easy online booking", icon: CalendarCheck },
  { label: "Dedicated customer support", icon: Headphones }
];

export async function WhyChoose() {
  const { name } = await getWorkshopProfile();
  return (
    <section className="relative overflow-hidden bg-[#07110f] px-4 py-10 text-white md:px-6 md:py-16">
      <div className="container-pad relative">
        <div className="group/why relative overflow-hidden rounded-[18px] border border-[rgba(228,178,74,0.72)] bg-[#081410] p-5 shadow-[0_30px_120px_rgba(0,0,0,0.42)] transition duration-500 hover:-translate-y-1 hover:border-[var(--gold-bright)] hover:shadow-[0_0_34px_rgba(228,178,74,0.18),0_38px_130px_rgba(0,0,0,0.52)] md:p-9 lg:p-12">
          <Image
            src="https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=1800&q=82"
            alt="Technician servicing a vehicle in a premium automotive workshop"
            fill
            sizes="(min-width: 1160px) 1160px, calc(100vw - 32px)"
            className="object-cover opacity-70 transition duration-[1400ms] ease-out group-hover/why:scale-105 group-hover/why:opacity-80"
            priority
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_66%,rgba(228,178,74,0.2),transparent_28%),linear-gradient(90deg,rgba(4,12,10,0.98)_0%,rgba(8,22,18,0.88)_43%,rgba(8,22,18,0.72)_72%,rgba(4,9,8,0.9)_100%)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,226,146,0.95),transparent)] transition duration-500 group-hover/why:opacity-100" />
          <div className="absolute inset-0 opacity-25 transition duration-500 [background:repeating-linear-gradient(150deg,rgba(228,178,74,0.16)_0_1px,transparent_1px_22px)] group-hover/why:opacity-40" />
          <div className="pointer-events-none absolute -inset-24 opacity-0 transition duration-700 [background:radial-gradient(circle_at_78%_18%,rgba(228,178,74,0.18),transparent_28%)] group-hover/why:opacity-100" />

          <div className="relative grid gap-10 lg:grid-cols-[0.43fr_0.57fr] lg:items-center">
            <Reveal>
              <div className="inline-flex items-center gap-3 rounded-full border border-[rgba(228,178,74,0.75)] bg-black/20 px-5 py-2 text-[11px] font-black tracking-[0.2em] text-[var(--gold-bright)] uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md">
                <Wrench size={15} />
                Why choose us
              </div>

              <h2 className="font-display mt-7 max-w-[620px] text-5xl leading-[0.95] text-balance uppercase md:text-6xl lg:text-7xl">
                Why choose <span className="block text-[var(--gold-bright)]">{name}</span>
              </h2>

              <div className="mt-6 flex max-w-[360px] items-center gap-4 text-[var(--gold-bright)]">
                <span className="h-px flex-1 bg-[currentColor]" />
                <Gauge size={28} />
                <span className="h-px flex-1 bg-[currentColor]" />
              </div>

              <p className="mt-7 max-w-[560px] text-base leading-8 text-white/82 md:text-lg">
                We combine experience, technology and honest service to deliver the best outcomes for your vehicle.
              </p>

              <Button href="/book" className="mt-8 gap-3 rounded-[8px] px-8 py-4 text-sm font-black tracking-[0.05em] uppercase">
                Book a service <ArrowRight size={22} />
              </Button>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="relative min-h-[320px] overflow-hidden rounded-[10px] border border-[rgba(228,178,74,0.66)] bg-[#0b1814] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_28px_80px_rgba(0,0,0,0.34)] md:min-h-[390px] lg:min-h-[430px]">
                <Image
                  src="https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1200&q=82"
                  alt="Premium vehicle service bay with a car being inspected"
                  fill
                  sizes="(min-width: 1024px) 620px, calc(100vw - 64px)"
                  className="object-cover transition duration-[1200ms] ease-out group-hover/why:scale-105"
                />
                <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,17,14,0.16),rgba(7,17,14,0.72)),linear-gradient(0deg,rgba(7,17,14,0.78),transparent_58%)]" />
                <div className="absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,226,146,1),transparent)]" />
                <div className="absolute right-0 bottom-0 left-0 p-6 md:p-8">
                  <div className="group/caption relative max-w-[360px] overflow-hidden rounded-[8px] border border-[rgba(228,178,74,0.48)] bg-black/28 p-5 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[var(--gold-bright)] hover:bg-black/42 hover:shadow-[0_0_30px_rgba(228,178,74,0.18),0_18px_44px_rgba(0,0,0,0.3)]">
                    <span className="absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,226,146,1),transparent)] opacity-0 transition duration-300 group-hover/caption:opacity-100" />
                    <p className="text-xs font-black tracking-[0.16em] text-[var(--gold-bright)] uppercase transition duration-300 group-hover/caption:tracking-[0.2em]">
                      Precision workshop care
                    </p>
                    <p className="font-display mt-3 text-3xl leading-tight text-white uppercase transition duration-300 group-hover/caption:text-[var(--gold-bright)]">
                      Built around the way your car drives
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <Stagger className="relative mt-12 grid overflow-hidden rounded-[8px] border border-[rgba(228,178,74,0.58)] bg-[linear-gradient(90deg,rgba(21,48,39,0.88),rgba(10,26,21,0.72))] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => (
              <StaggerItem key={benefit.title}>
                <div className="group/benefit flex h-full flex-col overflow-hidden border-b border-[rgba(228,178,74,0.24)] text-center transition duration-300 hover:-translate-y-1 hover:bg-white/8 sm:border-r lg:border-b-0">
                  <div className="relative min-h-[132px] overflow-hidden bg-black/20">
                    <Image
                      src={benefit.image}
                      alt={`${benefit.title} at ${name}`}
                      fill
                      sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, calc(100vw - 64px)"
                      className="object-cover opacity-82 transition duration-700 group-hover/benefit:scale-110 group-hover/benefit:opacity-100"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,17,14,0.12),rgba(7,17,14,0.78))]" />
                    <div className="absolute bottom-4 left-1/2 flex h-[58px] w-[58px] -translate-x-1/2 items-center justify-center rounded-[8px] border border-[rgba(228,178,74,0.82)] bg-black/42 text-[var(--gold-bright)] shadow-[0_0_24px_rgba(0,0,0,0.26)] backdrop-blur-md transition duration-300 group-hover/benefit:scale-105 group-hover/benefit:shadow-[0_0_28px_rgba(228,178,74,0.24)]">
                      <benefit.icon size={27} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col items-center p-5">
                    <h3 className="font-display text-lg leading-5 font-bold text-white uppercase">{benefit.title}</h3>
                    <span className="mt-4 h-px w-10 bg-[var(--gold-bright)]" />
                    <p className="mt-4 max-w-[210px] text-sm leading-6 text-white/72">{benefit.description}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <Stagger className="group/promises relative mt-2 grid overflow-hidden rounded-[8px] border border-[rgba(228,178,74,0.42)] bg-[rgba(11,24,20,0.82)] backdrop-blur-md transition duration-300 hover:border-[rgba(228,178,74,0.72)] hover:shadow-[0_0_28px_rgba(228,178,74,0.12)] sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((promise) => (
              <StaggerItem key={promise.label}>
                <div className="group/promise relative flex min-h-20 items-center gap-4 overflow-hidden border-b border-[rgba(228,178,74,0.22)] px-6 py-4 transition duration-300 hover:bg-[rgba(228,178,74,0.1)] sm:border-r lg:border-b-0">
                  <span className="absolute inset-y-4 left-0 w-px bg-[var(--gold-bright)] opacity-0 transition duration-300 group-hover/promise:opacity-100" />
                  <promise.icon
                    className="shrink-0 text-[var(--gold-bright)] transition duration-300 group-hover/promise:scale-110 group-hover/promise:drop-shadow-[0_0_12px_rgba(228,178,74,0.55)]"
                    size={27}
                  />
                  <p className="text-sm leading-5 font-black tracking-[0.06em] text-white/88 uppercase transition duration-300 group-hover/promise:translate-x-1 group-hover/promise:text-white">
                    {promise.label}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}
