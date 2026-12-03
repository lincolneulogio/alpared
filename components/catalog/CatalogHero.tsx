"use client";

import Link from "next/link";

import { HeroCrumbs } from "@/components/cart/PageHero";
import { HeroRule, HeroShell } from "@/components/common/HeroShell";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

export function CatalogHero() {
  const { content, categories } = useSiteSnapshot();
  const { image, alt } = useBannerImage("Catálogo");

  return (
    <HeroShell image={image} alt={alt ?? content.heroTitle} label="Catálogo AlpaRed" size="xl">
      <HeroCrumbs crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo" }]} />
      <h1 className="max-w-[640px] font-heading text-[30px] leading-[1.08] font-bold text-balance text-white sm:text-[44px] lg:text-[48px]">
        Nuestro catálogo
      </h1>
      <HeroRule />
      <p className="mt-5 max-w-[520px] text-[14px] leading-relaxed text-white/85 sm:text-[15px]">{content.heroSubtitle}</p>

      {categories.length > 0 ? <HeroCategoryPills categories={categories} /> : null}
    </HeroShell>
  );
}

/** Accesos rápidos a categorías en cápsulas de vidrio. */
export function HeroCategoryPills({ categories, prefix = "" }: { categories: { id: string; slug: string; name: string }[]; prefix?: string }) {
  return (
    <ul className="mt-7 flex flex-wrap gap-2 [text-shadow:none]" aria-label="Categorías activas">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/catalogo?categoria=${encodeURIComponent(category.slug)}`}
            className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:bg-accent hover:text-[#3d2b00]"
          >
            {prefix}
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
