"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { BadgeCheck, Leaf, Mountain, Users } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { HeroOverlays } from "@/components/common/HeroShell";
import { bannersForSlot } from "@/lib/site/banner-slots";
import { useSiteSnapshot } from "@/lib/site/use-site";

export function HeroSection() {
  const { settings, content, banners } = useSiteSnapshot();
  const heroBanners = bannersForSlot(banners, "Inicio");

  const hasMultipleBanners = heroBanners.length > 1;
  const singleImage = heroBanners[0]?.image ?? content.heroImage;

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, duration: 25 },
    hasMultipleBanners
      ? [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
      : []
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <section className="hero-shell relative isolate flex flex-col overflow-hidden bg-[#0b1f14]" aria-label="Presentación">
      <div className="absolute inset-0">
        {hasMultipleBanners ? (
          <div ref={emblaRef} className="h-full w-full overflow-hidden">
            <div className="flex h-full w-full">
              {heroBanners.map((banner, index) => (
                <div key={banner.id || index} className="relative h-full w-full shrink-0 grow-0 basis-full">
                  <Image
                    src={banner.image}
                    alt={banner.name || "Ovinos y camélidos de AlpaRed"}
                    unoptimized={banner.image.startsWith("https://")}
                    fill
                    priority={index === 0}
                    sizes="100vw"
                    className="object-cover object-center"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Image
            src={singleImage}
            alt={heroBanners[0]?.name ?? "Ovinos y camélidos de AlpaRed"}
            unoptimized={singleImage.startsWith("https://")}
            fill
            priority
            sizes="100vw"
            style={{ objectPosition: "center 42%" }}
            className="animate-hero-drift object-cover"
          />
        )}
        <HeroOverlays />
      </div>

      <div className="hero-copy relative mx-auto flex min-h-[480px] w-full max-w-7xl flex-1 items-center px-4 pt-16 pb-14 sm:min-h-[560px] sm:px-6 lg:min-h-[620px] lg:pt-20 lg:pb-20">
        <div className="max-w-[560px]">
          <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
            <span aria-hidden className="h-px w-6 bg-accent" />
            {settings.storeName}
          </p>
          <h1 className="font-heading text-4xl leading-[1.08] font-bold text-white sm:text-5xl lg:text-[54px]">
            {content.heroTitle}
          </h1>
          <p className="mt-4 max-w-[440px] text-[14.5px] leading-relaxed text-white/85">{content.heroSubtitle}</p>
          {content.announcement ? <p className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-sm">{content.announcement}</p> : null}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/catalogo"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-6 py-3 text-[14px] font-bold text-[#3d2b00] shadow-lg transition-colors hover:bg-accent-hover hover:text-white sm:w-auto"
            >
              Ver catálogo
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/nosotros"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-md border border-white/50 bg-white/5 px-5 py-3 text-[14px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:w-auto"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <Play size={11} fill="white" className="ml-px" />
              </span>
              Conoce nuestra historia
            </Link>
          </div>

          {hasMultipleBanners ? (
            <div className="mt-8 flex items-center gap-3">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Banners de portada">
                {heroBanners.map((banner, index) => (
                  <button
                    key={banner.id || index}
                    type="button"
                    onClick={() => emblaApi?.scrollTo(index)}
                    aria-label={`Ver banner ${index + 1}: ${banner.name || "Portada"}`}
                    aria-current={selectedIndex === index ? "true" : "false"}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      selectedIndex === index
                        ? "w-7 bg-accent shadow-sm"
                        : "w-2 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
              <div className="hidden sm:flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollPrev()}
                  aria-label="Banner anterior"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/50 hover:text-white"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollNext()}
                  aria-label="Siguiente banner"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/50 hover:text-white"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Barra de beneficios */}
      <div className="relative border-t border-white/10 bg-[#0e3a25]/95 backdrop-blur-sm">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-y-2 px-4 min-[480px]:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {content.heroStats.map(({ title, subtitle }, index) => {
            const icons = [Leaf, BadgeCheck, Mountain, Users];
            const Icon = icons[index % icons.length];
            return (
            <div key={title + subtitle} className="flex items-center gap-3 px-3 py-4 sm:px-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Icon size={18} className="text-accent" />
              </span>
              <span className="text-[12px] leading-snug text-white/90">
                <span className="block font-semibold">{title}</span>
                <span className="block text-white/75">{subtitle}</span>
              </span>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
