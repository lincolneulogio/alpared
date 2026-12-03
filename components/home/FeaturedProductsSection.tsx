"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { useSiteSnapshot } from "@/lib/site/use-site";
import { ProductCard } from "./cards/ProductCard";
import { SectionEyebrow } from "./shared/SectionHeading";
import { cn } from "@/lib/utils";

export function FeaturedProductsSection() {
  const { featuredProducts } = useSiteSnapshot();

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    dragFree: false,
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

  if (featuredProducts.length === 0) return null;

  return (
    <section className="bg-[#eef0e4] py-14 lg:py-20 dark:bg-[#141e18]" aria-label="Destacados del catálogo">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:gap-10">
        {/* Columna izquierda con información y controles */}
        <div className="flex shrink-0 flex-col items-start justify-center lg:w-[280px]">
          <SectionEyebrow>Destacados</SectionEyebrow>
          <h2 className="mt-2 font-heading text-[26px] leading-tight font-bold text-primary sm:text-[30px] lg:text-[32px] dark:text-[#78c895]">
            Calidad andina disponible para ti
          </h2>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">
            Descubre nuestra selección de ejemplares y productos, con la mejor genética y manejo responsable.
          </p>
          <Link
            href="/catalogo"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Ver catálogo completo
            <ArrowRight size={15} />
          </Link>

          {/* Flechas de navegación del carrusel */}
          <div className="mt-6 flex items-center gap-2">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              aria-label="Ver anteriores"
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
              aria-label="Ver siguientes"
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

        {/* Carrusel táctil Embla */}
        <div className="min-w-0 flex-1 overflow-hidden" ref={emblaRef}>
          <div className="-ml-3.5 flex touch-pan-y sm:-ml-4">
            {featuredProducts.map((product) => (
              <div
                key={product.id}
                className="min-w-0 flex-[0_0_82%] pl-3.5 min-[480px]:flex-[0_0_54%] sm:flex-[0_0_46%] sm:pl-4 lg:flex-[0_0_42%] xl:flex-[0_0_33.33%]"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
