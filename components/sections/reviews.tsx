import { Star } from "lucide-react";
import type { Review } from "@/types/content";
import { SectionIntro } from "@/components/ui/section-intro";
import { Stagger, StaggerItem } from "@/components/ui/reveal";

type ReviewsVariant = "home" | "dark" | "split" | "cream" | "minimal";

type ReviewsProps = {
  reviews: Review[];
  eyebrow?: string;
  title?: string;
  description?: string;
  variant?: ReviewsVariant;
};

const variantStyles: Record<
  ReviewsVariant,
  {
    section: string;
    card: string;
    quote: string;
    text: string;
    border: string;
    meta: string;
    light?: boolean;
  }
> = {
  home: {
    section: "workshop-section section-pad bg-[linear-gradient(180deg,#f8efe0_0%,#ead8b8_100%)] text-[var(--charcoal)]",
    card: "rounded-[16px] border border-[rgba(201,148,35,0.24)] bg-[#fff8ec]/70 p-7 shadow-[0_18px_45px_rgba(77,50,10,0.1)] backdrop-blur-md hover:border-[var(--gold)]/65 hover:bg-white/82 hover:shadow-[0_26px_72px_rgba(77,50,10,0.18)]",
    quote: "text-[var(--gold)]",
    text: "text-black/68",
    border: "border-[rgba(201,148,35,0.18)]",
    meta: "text-black/48"
  },
  dark: {
    section: "workshop-section section-pad bg-[#071d17] text-white",
    card: "rounded-[18px] border border-[rgba(255,112,0,0.28)] bg-white/[0.055] p-7 shadow-[0_24px_70px_rgba(0,0,0,0.24)] backdrop-blur-md hover:border-[var(--gold)] hover:bg-white/[0.09] hover:shadow-[0_30px_86px_rgba(255,112,0,0.12)]",
    quote: "text-[var(--gold-bright)]",
    text: "text-white/72",
    border: "border-white/10",
    meta: "text-white/50",
    light: true
  },
  split: {
    section: "section-pad bg-[#fffaf3] text-[var(--charcoal)]",
    card: "rounded-[8px] border-l-4 border-l-[var(--gold)] border-y border-r border-[rgba(201,148,35,0.22)] bg-white p-7 shadow-[0_18px_45px_rgba(77,50,10,0.08)] hover:bg-[#fffbf4] hover:shadow-[0_24px_64px_rgba(77,50,10,0.14)]",
    quote: "text-[#17342b]",
    text: "text-black/66",
    border: "border-black/10",
    meta: "text-black/48"
  },
  cream: {
    section: "section-pad bg-[#f1e4cd] text-[var(--charcoal)]",
    card: "rounded-[22px] border border-[#dec482] bg-[#fff9ec] p-7 shadow-[0_18px_55px_rgba(77,50,10,0.1)] hover:border-[var(--gold)] hover:bg-white",
    quote: "text-[var(--gold)]",
    text: "text-black/68",
    border: "border-[rgba(201,148,35,0.22)]",
    meta: "text-black/48"
  },
  minimal: {
    section: "section-pad bg-white text-[var(--charcoal)]",
    card: "rounded-none border-t border-[rgba(201,148,35,0.38)] bg-transparent p-6 shadow-none hover:bg-[#fff8ec]",
    quote: "text-[var(--gold)]",
    text: "text-black/64",
    border: "border-black/10",
    meta: "text-black/48"
  }
};

export function Reviews({
  reviews,
  eyebrow = "What our customers say",
  title = "Honest feedback from local drivers.",
  description,
  variant = "home"
}: ReviewsProps) {
  const styles = variantStyles[variant];

  return (
    <section className={styles.section}>
      <div className="container-pad relative">
        <SectionIntro eyebrow={eyebrow} title={title} align="center" light={styles.light}>
          {description ? <p>{description}</p> : null}
        </SectionIntro>
        <Stagger className="mt-12 grid gap-5 lg:grid-cols-3">
          {reviews.map((review) => (
            <StaggerItem key={review.name}>
              <article className={`group h-full transition duration-300 hover:-translate-y-2 ${styles.card}`}>
                <p className={`font-display text-5xl leading-none transition duration-300 group-hover:translate-x-1 ${styles.quote}`}>
                  &quot;
                </p>
                <div className="flex gap-1 text-[var(--gold)]">
                  {Array.from({ length: review.rating }).map((_, index) => (
                    <Star key={index} size={17} fill="currentColor" className="transition duration-300 group-hover:scale-110" />
                  ))}
                </div>
                <p className={`mt-5 text-base leading-7 ${styles.text}`}>{review.quote}</p>
                <div className={`mt-8 border-t pt-5 ${styles.border}`}>
                  <p className="font-bold">{review.name}</p>
                  <p className={`mt-1 text-sm ${styles.meta}`}>{review.vehicle}</p>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
