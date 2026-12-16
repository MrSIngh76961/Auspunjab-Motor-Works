"use client";

import Image from "next/image";
import Link from "next/link";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const { name, logoUrl } = useWorkshopBranding();
  return (
    <Link href="/" aria-label={`${name} home`} className="block shrink-0">
      <Image
        src={logoUrl ?? "/images/logo.jpeg"}
        alt={name}
        width={compact ? 108 : 150}
        height={compact ? 108 : 150}
        className={compact ? "h-16 w-16 object-contain" : "h-[76px] w-[76px] object-contain sm:h-[88px] sm:w-[88px]"}
        priority
      />
    </Link>
  );
}
