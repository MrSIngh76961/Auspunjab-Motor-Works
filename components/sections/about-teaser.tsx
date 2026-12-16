import Image from "next/image";
import { ArrowRight, BadgeCheck, Car, Handshake, Settings, Sofa, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { getWorkshopProfile } from "@/lib/settings/dal";

export async function AboutTeaser() {
  const { name } = await getWorkshopProfile();
  const values = [
    [
      "Modern workshop",
      "State-of-the-art equipment and technology.",
      Settings,
      "https://images.unsplash.com/photo-1486262715619-3417ca6ef29f?q=80&w=800&auto=format&fit=crop"
    ],
    [
      "All makes & models",
      "We service a wide range of vehicle brands.",
      Car,
      "https://images.unsplash.com/photo-1552820728-8ac41f1ce891?q=80&w=800&auto=format&fit=crop"
    ],
    [
      "Quality service",
      "Dealer-level standards at approachable prices.",
      BadgeCheck,
      "https://images.unsplash.com/photo-1487754180142-891d5cb049d1?q=80&w=800&auto=format&fit=crop"
    ],
    [
      "Comfortable lounge",
      "Relax while your vehicle is being cared for.",
      Sofa,
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?q=80&w=800&auto=format&fit=crop"
    ],
    ["Customer first", "Your satisfaction is our top priority.", UsersRound, ""],
    ["Honest advice", "Clear recommendations without pressure.", Handshake, ""]
  ];

  return (
    <section className="workshop-section section-pad bg-[#fbf4e8]">
      <div className="container-pad">
        <Reveal className="text-center">
          <p className="text-xs font-bold tracking-[0.3em] text-[var(--gold)] uppercase">About</p>
          <h2 className="font-display mx-auto mt-5 max-w-5xl text-5xl leading-[0.96] text-balance md:text-[6rem]">
            Passion for cars, commitment to quality
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 xl:grid-cols-[1.08fr_1.02fr] xl:items-center">
          <Reveal className="group relative min-h-[430px] overflow-hidden rounded-[28px] border border-[rgba(201,148,35,0.3)] shadow-[0_24px_70px_rgba(77,50,10,0.14)] transition duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/65 hover:shadow-[0_34px_92px_rgba(77,50,10,0.22)]">
            <Image
              src="https://images.unsplash.com/photo-1727893119356-1702fe921cf9?q=80&w=1450&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
              alt={`${name} workshop technician inspecting a vehicle`}
              fill
              sizes="(min-width: 1280px) 52vw, 100vw"
              className="object-cover transition duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 rounded-full border border-white/20 bg-black/25 px-4 py-2 text-[11px] font-semibold tracking-[0.2em] text-white/90 uppercase backdrop-blur-sm">
              {name} workshop technician
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="max-w-[620px]">
              <p className="text-lg leading-8 text-black/66 md:text-xl">
                At {name}, we treat every vehicle as if it were our own. Our mission is to provide top-quality automotive services with
                unmatched customer care.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {values.slice(0, 4).map(([title, description, Icon, imageUrl]) => (
                  <div
                    key={title as string}
                    className="group/card flex gap-4 rounded-[18px] border border-[rgba(201,148,35,0.22)] bg-white/62 p-4 shadow-[0_12px_30px_rgba(77,50,10,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[var(--gold)]/60 hover:bg-white hover:shadow-[0_18px_48px_rgba(77,50,10,0.14)]"
                  >
                    {imageUrl ? (
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[rgba(201,148,35,0.26)] transition duration-300 group-hover/card:scale-110">
                        <Image src={imageUrl as string} alt={title as string} fill className="object-cover" />
                      </div>
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(201,148,35,0.26)] bg-[#fff8ec] text-[var(--gold)] transition duration-300 group-hover/card:scale-110 group-hover/card:bg-[var(--gold)] group-hover/card:text-[var(--charcoal)]">
                        <Icon size={21} />
                      </span>
                    )}
                    <div>
                      <strong className="block text-sm font-bold text-[var(--charcoal)]">{title as string}</strong>
                      <span className="mt-1 block text-xs leading-5 text-black/58">{description as string}</span>
                    </div>
                  </div>
                ))}
              </div>

              <Button href="/about" className="mt-8 gap-2 uppercase">
                Read more about us <ArrowRight size={18} />
              </Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
