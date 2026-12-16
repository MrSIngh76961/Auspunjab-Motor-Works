import { Metadata } from "next";
import { Mail, MapPin, Phone, Clock, Facebook, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { ContactForm } from "@/components/sections/contact-form";
import { BrandsStrip } from "@/components/sections/brands-strip";
import { ServiceDifference } from "@/components/sections/service-difference";
import { Reviews } from "@/components/sections/reviews";
import { getReviews } from "@/lib/api/review-service";
import { getSiteContact, getWorkingHoursSummary } from "@/lib/settings/dal";
import { pageSocialMetadata } from "@/lib/seo";

const PAGE_DESCRIPTION =
  "Get in touch with AUSPUNJAB MOTOR WORKS. Contact us via phone, email, or visit our location for all your automotive service needs.";

export const metadata: Metadata = {
  title: "Contact Us",
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/contact"
  },
  ...pageSocialMetadata("Contact Us | AUSPUNJAB MOTOR WORKS", PAGE_DESCRIPTION, "/contact")
};

export default async function ContactPage() {
  const [reviews, contact, hours] = await Promise.all([getReviews(), getSiteContact(), getWorkingHoursSummary()]);
  const mapsQuery = encodeURIComponent(contact.address);

  const contactMethods = [
    {
      icon: Phone,
      title: "Phone",
      value: contact.phone,
      link: `tel:${contact.phone}`,
      description: "Call us for immediate assistance"
    },
    {
      icon: Mail,
      title: "Email",
      value: contact.email,
      link: `mailto:${contact.email}`,
      description: "Send us your inquiries"
    },
    {
      icon: MapPin,
      title: "Location",
      value: contact.address,
      link: `https://www.google.com/maps?q=${mapsQuery}`,
      description: "Visit our workshop"
    },
    {
      icon: Clock,
      title: "Hours",
      value: hours,
      link: "#",
      description: "Open during business hours"
    }
  ];

  return (
    <main className="pt-32 md:pt-40">
      {/* Hero Section */}
      <section
        className="relative overflow-hidden py-20 text-white md:py-32"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgba(9,20,18,0.9), rgba(16,37,31,0.74)), url('https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1900&q=80')",
          backgroundPosition: "center",
          backgroundSize: "cover"
        }}
      >
        <div className="absolute inset-0 opacity-35 [background:repeating-linear-gradient(145deg,rgba(228,178,74,0.14)_0_1px,transparent_1px_20px)]" />
        <div className="container-pad relative">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-bold tracking-[0.28em] text-[var(--gold)] uppercase">Get In Touch</p>
            <h1 className="font-display mt-6 text-5xl leading-[0.9] tracking-[-0.04em] uppercase md:text-6xl">
              We&apos;re Here to
              <br />
              <span className="text-[var(--gold)]">Help</span>
            </h1>
            <p className="mx-auto mt-8 max-w-2xl text-lg text-white/80">
              Have questions? Need to book a service? Get in touch with our team. We&apos;re ready to assist you with all your automotive
              needs.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Contact Methods */}
      <section className="section-pad bg-[#fbf4e8]">
        <div className="container-pad">
          <div className="mb-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {contactMethods.map((method) => {
              const Icon = method.icon;
              return (
                <Reveal key={method.title}>
                  <a href={method.link} className="group">
                    <div className="h-full rounded-[24px] border border-[rgba(201,148,35,0.2)] bg-white/60 p-6 shadow-[0_12px_30px_rgba(77,50,10,0.06)] transition duration-300 hover:-translate-y-2 hover:border-[var(--gold)]/60 hover:bg-white hover:shadow-[0_24px_68px_rgba(77,50,10,0.16)]">
                      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold)]/20 to-[var(--gold)]/5 transition duration-300 group-hover:scale-110 group-hover:from-[var(--gold)] group-hover:to-[var(--gold-bright)]">
                        <Icon size={24} className="text-[var(--gold)] transition duration-300 group-hover:text-[var(--charcoal)]" />
                      </div>
                      <h3 className="mb-2 font-bold text-[var(--charcoal)]">{method.title}</h3>
                      <p className="mb-2 text-sm text-black/60">{method.description}</p>
                      <p className="text-base font-semibold text-[var(--gold)] transition group-hover:text-[var(--gold-bright)]">
                        {method.value}
                      </p>
                    </div>
                  </a>
                </Reveal>
              );
            })}
          </div>

          {/* Contact Form & Map */}
          <div className="grid items-start gap-12 lg:grid-cols-2">
            {/* Contact Form */}
            <Reveal className="rounded-[28px] border border-[rgba(201,148,35,0.2)] bg-white/70 p-8 shadow-[0_20px_60px_rgba(77,50,10,0.1)] transition duration-500 hover:-translate-y-1 hover:border-[var(--gold)]/55 hover:bg-white/82 hover:shadow-[0_30px_84px_rgba(77,50,10,0.16)]">
              <h2 className="font-display mb-8 text-3xl text-[var(--charcoal)] uppercase md:text-4xl">Send us a Message</h2>

              <ContactForm />
            </Reveal>

            {/* Info Box */}
            <Reveal delay={0.1} className="space-y-8">
              <div
                className="rounded-[28px] border border-[rgba(201,148,35,0.28)] p-8 text-white shadow-[0_20px_60px_rgba(77,50,10,0.1)] transition duration-500 hover:-translate-y-2 hover:border-[var(--gold)]/70 hover:shadow-[0_32px_88px_rgba(77,50,10,0.22)]"
                style={{
                  backgroundImage:
                    "linear-gradient(135deg, rgba(15,31,28,0.9), rgba(26,47,42,0.78)), url('https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80')",
                  backgroundPosition: "center",
                  backgroundSize: "cover"
                }}
              >
                <h3 className="font-display mb-6 text-2xl uppercase">Visit Our Workshop</h3>
                <p className="mb-8 leading-relaxed text-white/80">
                  Our state-of-the-art workshop is fully equipped with the latest diagnostic and service equipment. Visit us to see the
                  difference quality makes.
                </p>

                <div className="mb-8 space-y-4">
                  <div className="flex items-start gap-4">
                    <MapPin size={20} className="mt-1 flex-shrink-0 text-[var(--gold)]" />
                    <div>
                      <p className="mb-1 font-semibold">Address</p>
                      <p className="text-sm text-white/70">{contact.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <Clock size={20} className="mt-1 flex-shrink-0 text-[var(--gold)]" />
                    <div>
                      <p className="mb-1 font-semibold">Working Hours</p>
                      <p className="text-sm text-white/70">{hours}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <Phone size={20} className="mt-1 flex-shrink-0 text-[var(--gold)]" />
                    <div>
                      <p className="mb-1 font-semibold">Phone</p>
                      <a href={`tel:${contact.phone}`} className="text-sm text-[var(--gold)] hover:text-[var(--gold-bright)]">
                        {contact.phone}
                      </a>
                      {contact.landline && (
                        <a
                          href={`tel:${contact.landline}`}
                          className="block text-sm text-[var(--gold)] hover:text-[var(--gold-bright)]"
                        >
                          {contact.landline}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 border-t border-white/10 pt-8">
                  <p className="text-sm font-semibold">Follow Us:</p>
                  <a
                    href="https://www.facebook.com/share/1YmfpJUNqu/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition hover:text-[var(--gold)]"
                  >
                    <Facebook size={18} />
                  </a>
                  <a
                    href="https://www.instagram.com/auspunjabmotorworks"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 transition hover:text-[var(--gold)]"
                  >
                    <Instagram size={18} />
                  </a>
                </div>
              </div>

              <div className="rounded-[28px] border border-[rgba(201,148,35,0.2)] bg-white/60 p-8 shadow-[0_12px_30px_rgba(77,50,10,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[var(--gold)]/55 hover:bg-white hover:shadow-[0_20px_58px_rgba(77,50,10,0.14)]">
                <h3 className="mb-4 font-bold text-[var(--charcoal)]">Quick Booking</h3>
                <p className="mb-6 text-sm text-black/60">Need to book a service quickly? Use our online booking system.</p>
                <Button href="/book" className="w-full gap-2">
                  Book a Service
                </Button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <BrandsStrip
        eyebrow="Ask us about your vehicle"
        title="Brands Our Workshop Supports"
        description="Contact us with your vehicle make and service concern, and we will guide you toward the right inspection or booking."
      />

      <ServiceDifference
        eyebrow="Quality parts, clear advice"
        title="Product brands"
        highlight="we recommend"
        description="Our recommendations are backed by reliable product brands selected for everyday performance, safety and longevity."
        trustedTitle="Recommended parts brands"
      />

      <Reviews
        reviews={reviews}
        eyebrow="Conversations that help"
        title="Customers mention the communication."
        description="From first contact to pickup, our team keeps things clear, calm and practical."
        variant="minimal"
      />

      {/* Map Placeholder Section */}
      <section className="bg-gradient-to-b from-[#fbf4e8] to-[#f5ead5] py-16">
        <div className="container-pad">
          <Reveal className="mb-8 text-center">
            <h2 className="font-display text-3xl text-[var(--charcoal)] uppercase">Find Us on the Map</h2>
          </Reveal>
          <div className="flex h-96 items-center justify-center overflow-hidden rounded-[28px] border border-[rgba(201,148,35,0.2)] bg-gray-200 shadow-[0_20px_60px_rgba(77,50,10,0.1)] transition duration-500 hover:-translate-y-1 hover:border-[var(--gold)]/60 hover:shadow-[0_30px_84px_rgba(77,50,10,0.16)]">
            <iframe
              title="Workshop location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d9018.260392739809!2d145.43888409812004!3d-38.09245821706785!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6ad61d3315a10f7f%3A0x8e2d5c55066a89e8!2sAuspunjab%20Motor%20Works!5e0!3m2!1sen!2s!4v1790147990067!5m2!1sen!2s"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
