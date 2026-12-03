"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { HeroRule, HeroShell, type HeroSize } from "@/components/common/HeroShell";
import type { BannerSlotId } from "@/lib/site/banner-slots";
import { useBannerImage } from "@/lib/site/use-site";

export interface Crumb {
  label: string;
  href?: string;
}

/** Miga de pan en cápsula translúcida, compartida por las portadas. */
export function HeroCrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav
      aria-label="Miga de pan"
      className="mb-4 inline-flex max-w-full items-center gap-1.5 self-start overflow-x-auto rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[12px] font-medium whitespace-nowrap backdrop-blur-md [scrollbar-width:none] [text-shadow:none] [&::-webkit-scrollbar]:hidden"
    >
      {crumbs.map((c, i) => (
        <span key={c.label} className="flex shrink-0 items-center gap-1.5">
          {i > 0 ? <ChevronRight size={12} className="shrink-0 text-accent" /> : null}
          {c.href ? (
            <Link href={c.href} className="shrink-0 text-white/75 transition-colors hover:text-accent">
              {c.label}
            </Link>
          ) : (
            <span aria-current="page" className="max-w-[50vw] truncate font-semibold text-white">
              {c.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** Portada interna con foto andina + miga de pan + título. La foto sale del espacio `slot` de Panel → Banners. */
export function PageHero({ crumbs, title, subtitle, slot, size = "md" }: { crumbs: Crumb[]; title: string; subtitle: string; slot: BannerSlotId; size?: HeroSize }) {
  const { image } = useBannerImage(slot);
  return (
    <HeroShell image={image} label={title} size={size}>
      <HeroCrumbs crumbs={crumbs} />
      <h1 className={size === "xl" ? "max-w-[640px] font-heading text-[30px] leading-[1.08] font-bold text-balance text-white sm:text-[44px] lg:text-[48px]" : "max-w-[640px] font-heading text-[28px] leading-[1.1] font-bold text-balance text-white sm:text-[40px]"}>{title}</h1>
      <HeroRule />
      <p className="mt-4 max-w-[520px] text-[14px] leading-relaxed text-white/85">{subtitle}</p>
    </HeroShell>
  );
}
