import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = {
  href?: string;
  children: ReactNode;
  variant?: "gold" | "dark" | "glass" | "cream";
  className?: string;
} & ComponentPropsWithoutRef<"button">;

const variants = {
  gold: "bg-[var(--gold)] text-[var(--charcoal)] shadow-[0_18px_40px_rgba(215,169,68,0.28)] hover:bg-[var(--gold-bright)]",
  dark: "bg-[var(--charcoal)] text-[var(--cream)] hover:bg-black",
  glass: "border border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/18",
  cream: "bg-[var(--cream)] text-[var(--charcoal)] hover:bg-white"
};

export function Button({ href, children, variant = "gold", className, ...props }: ButtonProps) {
  const classes = cn(
    "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-semibold transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--charcoal)]",
    "hover:-translate-y-0.5 active:translate-y-0",
    variants[variant],
    className
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
