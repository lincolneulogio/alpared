"use client";

import { HeroEyebrow, HeroRule, HeroShell } from "@/components/common/HeroShell";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

/** Cabecera de Nosotros. */
export function NosotrosHero() {
  const { content } = useSiteSnapshot();
  const { image, alt } = useBannerImage("Nosotros");
  return (
    <HeroShell image={image} alt={alt ?? "Ovinos y camélidos de los Andes, AlpaRed"} label="Sobre AlpaRed" size="xl">
      <HeroEyebrow>Sobre AlpaRed</HeroEyebrow>
      <h1 className="max-w-[600px] font-heading text-[30px] leading-[1.08] font-bold text-balance text-white sm:text-[44px] lg:text-[48px]">
        {content.heroTitle}
      </h1>
      <HeroRule />
      <p className="mt-5 max-w-[540px] text-[14px] leading-relaxed text-white/85 sm:text-[15px]">{content.history}</p>
    </HeroShell>
  );
}
