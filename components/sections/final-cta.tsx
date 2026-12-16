import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { getWorkshopProfile } from "@/lib/settings/dal";

export async function FinalCta() {
  const { name } = await getWorkshopProfile();
  return (
    <section className="group relative overflow-hidden bg-[var(--charcoal)] py-20 text-white">
      <Image
        src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=80"
        alt={`Premium vehicle ready for ${name} service booking`}
        fill
        sizes="100vw"
        className="object-cover opacity-55 transition duration-[1200ms] ease-out group-hover:scale-105 group-hover:opacity-65"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,37,31,0.92),rgba(16,37,31,0.32)),linear-gradient(180deg,rgba(201,148,35,0.08),rgba(16,37,31,0.88))]" />
      <div className="absolute inset-0 opacity-40 [background:repeating-linear-gradient(155deg,rgba(228,178,74,0.14)_0_1px,transparent_1px_18px)]" />

      <Reveal className="container-pad relative">
        <div className="max-w-3xl">
          <p className="mb-4 text-xs font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Ready when you are</p>
          <h2 className="font-display text-4xl leading-[1.04] text-balance uppercase md:text-6xl">
            Ready to keep your car in top condition?
          </h2>
          <p className="mt-4 text-lg text-white/72">Book your appointment today.</p>
          <Button href="/book" className="mt-8 gap-2 uppercase hover:shadow-[0_0_42px_rgba(201,148,35,0.34)]">
            Book a Service Now <ArrowRight size={18} />
          </Button>
        </div>
      </Reveal>
    </section>
  );
}
