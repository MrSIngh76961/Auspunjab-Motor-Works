import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function SectionIntro({
  eyebrow,
  title,
  children,
  align = "left",
  light = false
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  align?: "left" | "center";
  light?: boolean;
}) {
  return (
    <Reveal className={cn("max-w-3xl", align === "center" && "mx-auto text-center", light ? "text-white" : "text-[var(--charcoal)]")}>
      <p className="mb-4 text-xs font-bold tracking-[0.28em] text-[var(--gold)] uppercase">{eyebrow}</p>
      <h2 className="font-display text-4xl leading-[1.05] text-balance md:text-6xl">{title}</h2>
      {children ? (
        <div className={cn("mt-5 text-base leading-8 md:text-lg", light ? "text-white/72" : "text-black/62")}>{children}</div>
      ) : null}
    </Reveal>
  );
}
