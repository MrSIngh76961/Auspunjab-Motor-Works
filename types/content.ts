import type { LucideIcon } from "lucide-react";

export interface Service {
  slug: string;
  title: string;
  category: string;
  description: string;
  image: string;
  priceFrom: number;
  duration: string;
  inclusions: string[];
}

export interface Brand {
  name: string;
}

export interface Review {
  name: string;
  vehicle: string;
  rating: number;
  quote: string;
}

export interface Stat {
  value: number;
  suffix?: string;
  label: string;
}

export interface Benefit {
  title: string;
  description: string;
  icon: LucideIcon;
}
