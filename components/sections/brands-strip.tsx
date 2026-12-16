import Image from "next/image";
import { SectionIntro } from "@/components/ui/section-intro";

const brands = [
  { name: "BMW", logo: "/images/brands/bmw.svg" },
  { name: "Mercedes-Benz", logo: "/images/brands/mercedes.svg" },
  { name: "Audi", logo: "/images/brands/audi.svg" },
  { name: "Toyota", logo: "/images/brands/toyota.svg" },
  { name: "Lexus", logo: "/images/brands/lexus.svg" },
  { name: "Honda", logo: "/images/brands/honda.svg" },
  { name: "Ford", logo: "/images/brands/ford.svg" },
  { name: "Kia", logo: "/images/brands/kia.svg" },
  { name: "Nissan", logo: "/images/brands/nissan.svg" },
  { name: "Volkswagen", logo: "/images/brands/volkswagen.svg" }
];

type BrandsStripProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
};

export function BrandsStrip({
  eyebrow = "Expertise Across Premium Makes",
  title = "Brands We Service",
  description = "Our state-of-the-art workshop is equipped with specialized diagnostic tools and OEM parts to service all major automotive brands with absolute precision and care."
}: BrandsStripProps) {
  const brandLoop = [...brands, ...brands, ...brands]; // Duplicated to ensure seamless loop

  return (
    <section className="workshop-section relative overflow-hidden border-y border-[rgba(255,112,0,0.15)] bg-[#071d17] py-20">
      {/* Premium Background Effects */}
      <div className="pointer-events-none absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,112,0,0.05),transparent_70%)]" />

      <div className="container-pad relative z-10">
        <div className="mb-14">
          <SectionIntro eyebrow={eyebrow} title={title} align="center" light>
            <p>{description}</p>
          </SectionIntro>
        </div>

        <div className="brand-marquee relative overflow-hidden py-4">
          {/* Gradient fade borders to blend nicely with the dark background */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-32 bg-[linear-gradient(90deg,#071d17,transparent)]" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-32 bg-[linear-gradient(270deg,#071d17,transparent)]" />

          <div className="brand-marquee-track flex w-max gap-6">
            {brandLoop.map((brand, index) => (
              <div
                key={`${brand.name}-${index}`}
                className="group/brand relative w-[190px] shrink-0 overflow-hidden rounded-[16px] border border-white/5 bg-[#0a251e] p-5 text-center shadow-[0_8px_30px_rgba(0,0,0,0.4)] transition duration-500 hover:-translate-y-2 hover:border-[var(--gold)] hover:bg-[#0d2e25] hover:shadow-[0_20px_50px_rgba(255,112,0,0.15)] md:w-[220px]"
              >
                {/* Glowing top accent on hover */}
                <span className="absolute inset-x-8 top-0 h-[2px] bg-[linear-gradient(90deg,transparent,var(--gold),transparent)] opacity-0 transition duration-500 group-hover/brand:opacity-100" />

                <div className="relative mx-auto flex h-[90px] w-full items-center justify-center rounded-[12px] bg-white/5 p-4 shadow-[inset_0_2px_10px_rgba(255,255,255,0.02)] transition duration-500 group-hover/brand:scale-[1.08] group-hover/brand:bg-white/10 group-hover/brand:shadow-[0_0_20px_rgba(255,112,0,0.1)]">
                  <Image
                    src={brand.logo}
                    alt={`${brand.name} logo`}
                    width={110}
                    height={64}
                    className="h-[64px] w-[110px] object-contain drop-shadow-[0_2px_10px_rgba(255,255,255,0.1)] transition duration-500"
                  />
                </div>
                <div className="relative mt-5">
                  <p className="text-sm font-black tracking-[0.1em] text-white/80 uppercase transition duration-500 group-hover/brand:text-[var(--gold)]">
                    {brand.name}
                  </p>
                  <p className="mt-1 text-[9px] tracking-[0.2em] text-[var(--gold)]/0 uppercase transition duration-500 group-hover/brand:text-[var(--gold)]/70">
                    Certified
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
