import { Metadata } from "next";
import { MapPin, Clock, MessageSquare, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { BrandsStrip } from "@/components/sections/brands-strip";
import { ServiceDifference } from "@/components/sections/service-difference";
import { Reviews } from "@/components/sections/reviews";
import { GuestBookingForm } from "@/components/booking/guest-booking-form";
import { getReviews } from "@/lib/api/review-service";
import { getAllServices } from "@/lib/api/services-service";
import { getSiteContact, getWorkingHoursSummary } from "@/lib/settings/dal";
import { pageSocialMetadata } from "@/lib/seo";

const PAGE_DESCRIPTION =
  "Book your automotive service at AUSPUNJAB MOTOR WORKS. Quick, easy, and convenient online booking.";

export const metadata: Metadata = {
  title: "Book a Service",
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/book"
  },
  ...pageSocialMetadata("Book a Service | AUSPUNJAB MOTOR WORKS", PAGE_DESCRIPTION, "/book")
};

export default async function BookPage() {
  const [reviews, services, contact, hoursSummary] = await Promise.all([
    getReviews(),
    getAllServices(),
    getSiteContact(),
    getWorkingHoursSummary()
  ]);
  const hoursLines = hoursSummary.split(", ");

  return (
    <main className="booking-page pt-32 md:pt-40">
      {/* Booking Form Section */}
      <section
        className="section-pad bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgba(12,24,21,0.68), rgba(201,148,35,0.24)), url('https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=2400&q=90')"
        }}
      >
        <div className="container-pad relative">
          <div className="grid gap-12 lg:grid-cols-3 lg:items-stretch">
            {/* Form */}
            <Reveal className="rounded-[28px] border border-[rgba(201,148,35,0.34)] bg-[linear-gradient(135deg,#f5ddb0_0%,#e5bd63_48%,#b98223_100%)] p-8 shadow-[0_20px_60px_rgba(77,50,10,0.18)] md:p-10 lg:col-span-2">
              <GuestBookingForm services={services} />
            </Reveal>

            {/* Sidebar */}
            <Reveal delay={0.1} className="flex h-full flex-col gap-6">
              {/* Info Cards */}
              <div className="rounded-[24px] border border-[rgba(201,148,35,0.2)] bg-white/60 p-6 shadow-[0_12px_30px_rgba(77,50,10,0.06)]">
                <h3 className="mb-6 flex items-center gap-2 font-bold text-[var(--charcoal)]">
                  <MessageSquare size={20} className="text-[var(--gold)]" />
                  Booking Process
                </h3>
                <ol className="space-y-4 text-sm">
                  {["Fill in your details", "Select your service", "Choose date & time", "Confirm booking", "Receive confirmation"].map(
                    (step, idx) => (
                      <li key={step} className="flex gap-3">
                        <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[var(--gold)]/20 text-xs font-bold text-[var(--gold)]">
                          {idx + 1}
                        </span>
                        <span className="mt-0.5 text-black/70">{step}</span>
                      </li>
                    )
                  )}
                </ol>
              </div>

              {/* Why Book With Us */}
              <div className="rounded-[24px] border border-[rgba(201,148,35,0.2)] bg-gradient-to-br from-[#0f1f1c] to-[#1a2f2a] p-6 text-white shadow-[0_12px_30px_rgba(77,50,10,0.06)]">
                <h3 className="mb-4 font-bold">Why Book With Us?</h3>
                <ul className="space-y-3">
                  {["Instant confirmation", "No hidden charges", "Flexible scheduling", "Expert technicians", "Quality assured"].map(
                    (item) => (
                      <li key={item} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 size={16} className="flex-shrink-0 text-[var(--gold)]" />
                        <span className="text-white/80">{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              {/* Service Hours */}
              <div className="rounded-[24px] border border-[rgba(201,148,35,0.2)] bg-white/60 p-6 shadow-[0_12px_30px_rgba(77,50,10,0.06)]">
                <h3 className="mb-4 flex items-center gap-2 font-bold text-[var(--charcoal)]">
                  <Clock size={20} className="text-[var(--gold)]" />
                  Service Hours
                </h3>
                <div className="space-y-2 text-sm text-black/70">
                  {hoursLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>

              {/* Contact Support */}
              <div className="rounded-[24px] border border-[rgba(201,148,35,0.2)] bg-white/60 p-6 shadow-[0_12px_30px_rgba(77,50,10,0.06)]">
                <h3 className="mb-3 text-sm font-bold text-[var(--charcoal)]">Need Help?</h3>
                <p className="mb-4 text-xs text-black/60">Call us directly or visit our contact page for support.</p>
                <Button href="/contact" className="w-full gap-2 py-2 text-sm">
                  Contact Us
                </Button>
              </div>

              {/* Workshop Address */}
              <div className="flex flex-1 flex-col rounded-[24px] border border-[rgba(201,148,35,0.24)] bg-white/60 p-6 shadow-[0_12px_30px_rgba(77,50,10,0.06)]">
                <h3 className="mb-4 flex items-center gap-2 font-bold text-[var(--charcoal)]">
                  <MapPin size={20} className="text-[var(--gold)]" />
                  Workshop Address
                </h3>
                <p className="text-sm leading-6 text-black/70">{contact.address}</p>
                <div className="mt-auto space-y-2 border-t border-[rgba(201,148,35,0.16)] pt-4 text-xs text-black/60">
                  <p>Please arrive 10 minutes before your booking.</p>
                  <p>Bring your service history if available.</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <BrandsStrip
        eyebrow="Book with make-specific confidence"
        title="Brands Ready for Booking"
        description="Tell us your vehicle make and model, and our team will prepare the right service approach before your appointment."
      />

      <ServiceDifference
        eyebrow="Prepared for your appointment"
        title="Service products"
        highlight="ready to go"
        description="We rely on proven parts and product brands so your booked service can be completed with quality and consistency."
        trustedTitle="Booking-ready brands"
      />

      <Reviews
        reviews={reviews}
        eyebrow="Before you book"
        title="Booked by drivers who value clarity."
        description="See why customers choose our online booking for easy scheduling, clear communication and dependable workshop timing."
        variant="cream"
      />

      {/* FAQ Section */}
      <section className="bg-gradient-to-b from-[#fbf4e8] to-white py-12 md:py-16">
        <div className="container-pad">
          <div className="mx-auto max-w-3xl">
            <Reveal className="mb-8 text-center">
              <h2 className="font-display text-3xl text-[var(--charcoal)] uppercase md:text-4xl">Frequently Asked Questions</h2>
            </Reveal>

            <div className="space-y-3">
              {[
                {
                  q: "How soon will I receive a confirmation?",
                  a: "You'll receive an email confirmation within 2 hours of booking during business hours."
                },
                {
                  q: "Can I reschedule my booking?",
                  a: "Yes, you can reschedule up to 24 hours before your appointment by contacting us."
                },
                {
                  q: "What if I need emergency service?",
                  a: "For emergency services, please call us directly. We have priority slots available."
                },
                {
                  q: "Do you provide warranty on services?",
                  a: "Yes, all our services come with a comprehensive warranty guarantee."
                }
              ].map((faq, idx) => (
                <Reveal key={idx} delay={0.05 * idx}>
                  <details className="group rounded-[12px] border border-[rgba(201,148,35,0.2)] bg-white/72 px-5 py-4 shadow-[0_10px_28px_rgba(77,50,10,0.05)]">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-[var(--charcoal)] md:text-base">
                      {faq.q}
                      <span className="transition group-open:rotate-180">▼</span>
                    </summary>
                    <p className="mt-4 text-sm leading-6 text-black/70">{faq.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
