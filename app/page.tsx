import { BookingSteps } from "@/components/sections/booking-steps";
import { BrandsStrip } from "@/components/sections/brands-strip";
import { ContactLocation } from "@/components/sections/contact-location";
import { FinalCta } from "@/components/sections/final-cta";
import { HomeHero } from "@/components/sections/home-hero";
import { Reviews } from "@/components/sections/reviews";
import { ServiceOverview } from "@/components/sections/service-overview";
import { ServiceDifference } from "@/components/sections/service-difference";
import { WhyChoose } from "@/components/sections/why-choose";
import { getReviews } from "@/lib/api/review-service";
import { getFeaturedServices } from "@/lib/api/services-service";

export default async function Home() {
  const [services, reviews] = await Promise.all([getFeaturedServices(), getReviews()]);

  return (
    <main>
      <HomeHero />
      <BrandsStrip />
      <ServiceOverview services={services} />
      <WhyChoose />
      <ServiceDifference />
      <BookingSteps />
      <Reviews reviews={reviews} />
      <FinalCta />
      <ContactLocation />
    </main>
  );
}
