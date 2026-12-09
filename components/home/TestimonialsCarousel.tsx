"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import AutoPlay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Image from "next/image";

import { useSiteSnapshot } from "@/lib/site/use-site";
import { cn } from "@/lib/utils";

export function TestimonialsCarousel() {
  const { content } = useSiteSnapshot();
  const testimonials = (content?.testimonials ?? []).filter((testimonial) => testimonial.active !== false);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { align: "center", containScroll: "trimSnaps", loop: true },
    [AutoPlay({ delay: 5000, stopOnInteraction: true })]
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
    setSelectedIndex(emblaApi.selectedScrollSnap());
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

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  if (testimonials.length === 0) return null;

  return (
    <section className="bg-gradient-to-b from-white to-[#f8f9f7] py-14 lg:py-20 dark:from-background dark:to-[#0f1612]" aria-label="Testimonios de clientes">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-12 text-center">
          {content?.testimonialsEyebrow ? (
            <p className="text-sm font-semibold uppercase tracking-wider text-primary dark:text-[#78c895]">
              {content.testimonialsEyebrow}
            </p>
          ) : null}
          <h2 className="mt-2 font-heading text-3xl font-bold text-[#1a1a1a] sm:text-4xl dark:text-white">
            {content?.testimonialsTitle}
          </h2>
          {content?.testimonialsSubtitle ? (
            <p className="mt-4 text-base text-[#666] dark:text-[#a4b0a7]">
              {content.testimonialsSubtitle}
            </p>
          ) : null}
        </div>

        {/* Carrusel */}
        <div className="relative">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex touch-pan-y -ml-4 md:-ml-6">
              {testimonials.map((testimonial) => (
                <div
                  key={testimonial.id}
                  className="min-w-0 flex-[0_0_100%] pl-4 sm:flex-[0_0_60%] md:flex-[0_0_50%] md:pl-6 lg:flex-[0_0_calc(50%-12px)]"
                >
                  <div className="h-full rounded-lg border border-[#e5e7eb] bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-[#2a3f2e] dark:bg-[#1a2620]">
                    {/* Logo y Rating */}
                    <div className="mb-4 flex items-start justify-between gap-3">
                      {testimonial.companyLogo ? (
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-[#eef3ec] ring-1 ring-[#e5e7eb] dark:bg-[#267747]/20 dark:ring-[#2a3f2e]">
                          <Image
                            src={testimonial.companyLogo}
                            alt={testimonial.companyName || testimonial.contactName}
                            fill
                            sizes="48px"
                            unoptimized={testimonial.companyLogo.startsWith("https://")}
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <span aria-hidden className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#eef3ec] font-heading text-[15px] font-bold text-primary dark:bg-[#267747]/20 dark:text-[#a6d7b2]">
                          {testimonial.contactName.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
                        </span>
                      )}
                      <div className="flex gap-1">
                        {Array.from({ length: testimonial.rating }).map((_, i) => (
                          <Star
                            key={i}
                            size={16}
                            className="fill-[#fbbf24] text-[#fbbf24]"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Quote */}
                    <blockquote className="mb-5 text-[15px] leading-relaxed text-[#475467] dark:text-[#c0cac1]">
                      &quot;{testimonial.quote}&quot;
                    </blockquote>

                    {/* Footer */}
                    <div className="border-t border-[#e5e7eb] pt-4 dark:border-[#2a3f2e]">
                      <p className="font-semibold text-[#1a1a1a] dark:text-white">
                        {testimonial.contactName}
                      </p>
                      {[testimonial.role, testimonial.companyName, testimonial.country].some(Boolean) ? (
                        <p className="text-sm text-[#666] dark:text-[#a4b0a7]">
                          {[testimonial.role, testimonial.companyName, testimonial.country].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Botones de navegación */}
          <button
            onClick={scrollPrev}
            disabled={!canScrollPrev}
            aria-label="Testimonial anterior"
            className={cn(
              "absolute -left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md transition-all dark:bg-[#1a2620]",
              !canScrollPrev
                ? "cursor-not-allowed opacity-30"
                : "hover:bg-primary hover:text-white dark:hover:bg-[#78c895]"
            )}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={scrollNext}
            disabled={!canScrollNext}
            aria-label="Siguiente testimonial"
            className={cn(
              "absolute -right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md transition-all dark:bg-[#1a2620]",
              !canScrollNext
                ? "cursor-not-allowed opacity-30"
                : "hover:bg-primary hover:text-white dark:hover:bg-[#78c895]"
            )}
          >
            <ChevronRight size={20} />
          </button>

          {/* Dot indicators */}
          <div className="mt-8 flex justify-center gap-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => scrollTo(index)}
                aria-label={`Ir al testimonial ${index + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all",
                  selectedIndex === index
                    ? "w-8 bg-primary dark:bg-[#78c895]"
                    : "w-2 bg-[#d1d5db] dark:bg-[#3a4e3d]"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
