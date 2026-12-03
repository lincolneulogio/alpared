"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogCard } from "@/components/catalog";
import type { CatalogProduct } from "@/components/catalog/data";
import { getRelatedProducts } from "./data";
import { cn } from "@/lib/utils";

/** Carrusel táctil de artículos relacionados con Embla Carousel. */
export function RelatedProducts({
  product,
  products,
}: {
  product: CatalogProduct;
  products: CatalogProduct[];
}) {
  const related = getRelatedProducts(product, products);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  if (related.length === 0) return null;

  return (
    <section className="mt-4 border-t border-[#eef0ec] bg-[#faf8f1] py-10 dark:bg-background dark:border-[#304036]" aria-label="También te puede interesar">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-[22px] font-bold text-[#17251c] dark:text-[#e8efe9]">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />
              También te puede interesar
            </h2>
            <p className="mt-1 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">También te puede interesar</p>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              aria-label="Relacionados anteriores"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition-all dark:bg-card",
                !canScrollPrev
                  ? "cursor-not-allowed opacity-40"
                  : "hover:bg-primary hover:text-white"
              )}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canScrollNext}
              aria-label="Relacionados siguientes"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition-all dark:bg-card",
                !canScrollNext
                  ? "cursor-not-allowed opacity-40"
                  : "hover:bg-primary hover:text-white"
              )}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        {/* Contenedor táctil Embla */}
        <div className="mt-5 overflow-hidden" ref={emblaRef}>
          <div className="-ml-4 flex touch-pan-y">
            {related.map((item) => (
              <div
                key={item.id}
                className="min-w-0 flex-[0_0_72%] pl-4 min-[480px]:flex-[0_0_50%] sm:flex-[0_0_33.33%] lg:flex-[0_0_25%]"
              >
                <CatalogCard product={item} className="w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
