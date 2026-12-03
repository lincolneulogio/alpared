"use client";

import Link from "next/link";
import { ArrowRight, Beef, Rabbit, Shapes } from "lucide-react";
import type { Category } from "./data";
import { catalogLineOf } from "@/lib/catalog/lines";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { CategoryCard } from "./cards/CategoryCard";
import { SectionEyebrow } from "./shared/SectionHeading";

export function CategoriesSection() {
  const { categories } = useSiteSnapshot();
  const iconBySlug = { ovinos: Beef, ovejas: Beef, alpacas: Rabbit, camelidos: Rabbit } as const;
  const cards: Category[] = categories.map((category) => ({
    id: category.id,
    label: category.name,
    description:
      category.description ?? catalogLineOf(category.slug)?.description ?? "Explora lo disponible en esta categoría.",
    href: `/catalogo?categoria=${encodeURIComponent(category.slug)}`,
    imageSrc: category.imageSrc,
    icon: iconBySlug[category.slug as keyof typeof iconBySlug] ?? Shapes,
  }));

  return (
    <section className="bg-white py-14 lg:py-20 dark:bg-background" aria-label="Categorías del catálogo">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionEyebrow>Nuestras categorías</SectionEyebrow>
            <h2 className="mt-2 font-heading text-[28px] font-bold text-primary sm:text-[32px] dark:text-[#78c895]">
              Lo mejor de nuestra tierra
            </h2>
          </div>
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-colors hover:text-accent-hover dark:text-[#78c895]"
          >
            Ver todas las categorías
            <ArrowRight size={15} className="text-accent" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
          {cards.length === 0 ? <p className="col-span-full rounded-xl bg-[#faf8f1] p-6 text-center text-sm text-[#66736a] dark:bg-muted dark:text-[#a4b0a7]">Aún no hay categorías activas.</p> : null}
        </div>
      </div>
    </section>
  );
}
