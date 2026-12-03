"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogCard } from "@/components/catalog/CatalogCard";
import { useSiteSnapshot } from "@/lib/site/use-site";

/** Carrusel con artículos activos seleccionados en el CMS. */
export function RelatedCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { featuredProducts } = useSiteSnapshot();
  const products = featuredProducts.slice(0, 4);

  if (products.length === 0) return null;

  return (
    <section className="bg-[#faf8f1] py-10 dark:bg-background" aria-label="También te puede interesar">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="flex items-center gap-2 font-heading text-[20px] font-bold text-[#17251c] dark:text-[#e8efe9]">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />
            También te puede interesar
          </h2>
          <Link href="/catalogo" className="hidden items-center gap-1.5 text-[12.5px] font-semibold text-primary hover:text-accent-hover sm:inline-flex dark:text-[#78c895]">
            Ver todo el catálogo
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="relative mt-5">
          <div ref={trackRef} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {products.map((product) => (
              <CatalogCard key={product.id} product={product} className="w-[70vw] max-w-[240px] shrink-0 snap-start sm:w-64" />
            ))}
          </div>
          <button type="button" aria-label="Anteriores" onClick={() => trackRef.current?.scrollBy({ left: -(trackRef.current?.clientWidth ?? 560) * 0.85, behavior: "smooth" })} className="absolute top-1/3 -left-3 hidden h-9 w-9 items-center justify-center rounded-full bg-white shadow-md hover:bg-primary hover:text-white md:flex dark:bg-card">
            <ChevronLeft size={17} />
          </button>
          <button type="button" aria-label="Siguientes" onClick={() => trackRef.current?.scrollBy({ left: (trackRef.current?.clientWidth ?? 560) * 0.85, behavior: "smooth" })} className="absolute top-1/3 -right-3 hidden h-9 w-9 items-center justify-center rounded-full bg-white shadow-md hover:bg-primary hover:text-white md:flex dark:bg-card">
            <ChevronRight size={17} />
          </button>
        </div>
        <div className="mt-4 text-center sm:hidden">
          <Link href="/catalogo" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary hover:text-accent-hover dark:text-[#78c895]">
            Ver todo el catálogo
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
