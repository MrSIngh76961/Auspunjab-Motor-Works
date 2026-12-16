import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSiteContact, getWorkingHoursSummary } from "@/lib/settings/dal";
import { Reveal } from "@/components/ui/reveal";

const MAP_EMBED_SRC =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d9018.260392739809!2d145.43888409812004!3d-38.09245821706785!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6ad61d3315a10f7f%3A0x8e2d5c55066a89e8!2sAuspunjab%20Motor%20Works!5e0!3m2!1sen!2s!4v1790147990067!5m2!1sen!2s";

export async function ContactLocation() {
  const [contact, hours] = await Promise.all([getSiteContact(), getWorkingHoursSummary()]);
  return (
    <section className="workshop-section section-pad bg-[#f4ead9]">
      <div className="container-pad relative grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <Reveal>
          <p className="mb-4 text-xs font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Visit</p>
          <h2 className="font-display text-4xl leading-[1.06] md:text-6xl">Contact and location.</h2>
          <div className="mt-8 grid gap-4">
            {[
              [MapPin, contact.address],
              [Clock, hours],
              [Phone, contact.phone],
              ...(contact.landline ? [[Phone, contact.landline]] : []),
              [Mail, contact.email]
            ].map(([Icon, text]) => (
              <div
                key={text as string}
                className="group/item flex gap-4 rounded-[16px] border border-[rgba(201,148,35,0.24)] bg-white/58 p-5 shadow-[0_12px_32px_rgba(77,50,10,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[var(--gold)]/60 hover:bg-white hover:shadow-[0_18px_46px_rgba(77,50,10,0.13)]"
              >
                <Icon size={22} className="mt-1 shrink-0 text-[var(--gold)] transition duration-300 group-hover/item:scale-110" />
                <span className="text-black/68">{text as string}</span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal
          delay={0.1}
          className="min-h-[420px] overflow-hidden rounded-[18px] border border-[rgba(201,148,35,0.34)] bg-[linear-gradient(135deg,#10251f,#1c4035)] p-6 text-white shadow-[0_24px_70px_rgba(77,50,10,0.18)] transition duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/65 hover:shadow-[0_34px_92px_rgba(77,50,10,0.24)]"
        >
          <div className="flex h-full flex-col gap-5 rounded-[14px] border border-white/10 bg-[radial-gradient(circle_at_28%_25%,rgba(201,148,35,0.24),transparent_28%),linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))] p-6">
            <p className="text-xs font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Find us</p>
            <div className="min-h-[220px] flex-1 overflow-hidden rounded-[12px] border border-white/15">
              <iframe
                title="Workshop location"
                src={MAP_EMBED_SRC}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button href="/contact" variant="cream">
                Contact us
              </Button>
              <Button href="/book" variant="glass">
                Book service
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
