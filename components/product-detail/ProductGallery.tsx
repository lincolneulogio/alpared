"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CatalogProduct } from "@/components/catalog/data";
import { ControlledImageZoom } from "@/components/ui/ImageZoom";

interface ProductGalleryProps {
  product: CatalogProduct;
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  // Asegurar lista de imágenes
  const gallery = product.imageGallery?.length ? product.imageGallery : [product.imageSrc];

  // 1. Carrusel Principal
  const [mainRef, mainApi] = useEmblaCarousel({
    loop: gallery.length > 1,
    duration: 25,
  });

  // 2. Carrusel de Miniaturas
  const [thumbsRef, thumbsApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  // Sincronizar selección del carrusel principal
  const onSelect = useCallback(() => {
    if (!mainApi || !thumbsApi) return;
    const index = mainApi.selectedScrollSnap();
    setSelectedIndex(index);
    thumbsApi.scrollTo(index);
  }, [mainApi, thumbsApi]);

  useEffect(() => {
    if (!mainApi) return;
    onSelect();
    mainApi.on("select", onSelect);
    mainApi.on("reInit", onSelect);

    return () => {
      mainApi.off("select", onSelect);
    };
  }, [mainApi, onSelect]);

  const scrollTo = useCallback(
    (index: number) => {
      if (!mainApi) return;
      mainApi.scrollTo(index);
    },
    [mainApi]
  );

  const scrollPrev = useCallback(() => {
    mainApi?.scrollPrev();
  }, [mainApi]);

  const scrollNext = useCallback(() => {
    mainApi?.scrollNext();
  }, [mainApi]);

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3.5 sm:flex-row">
      {/* Miniaturas sincronizadas con Embla */}
      {gallery.length > 1 ? (
        <div className="w-full shrink-0 sm:w-16 lg:w-20" aria-label="Miniaturas de la galería">
          <div ref={thumbsRef} className="overflow-hidden">
            <div className="flex flex-row gap-2 pb-1 sm:flex-col sm:overflow-visible sm:pb-0">
              {gallery.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => scrollTo(index)}
                  aria-label={`Ver imagen ${index + 1} de ${gallery.length}`}
                  aria-pressed={selectedIndex === index}
                  className={cn(
                    "relative aspect-square h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all sm:h-auto sm:w-full",
                    selectedIndex === index
                      ? "border-primary shadow-sm ring-2 ring-primary/20"
                      : "border-transparent opacity-75 hover:opacity-100 hover:border-primary/40"
                  )}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="80px"
                    unoptimized={src.startsWith("https://")}
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Carrusel Principal con gestos táctiles y Zoom fluido tipo Medium */}
      <div className="relative aspect-[4/3] min-w-0 flex-1 overflow-hidden rounded-2xl bg-[#eef0ec] shadow-inner sm:aspect-[4/3.4] dark:bg-muted">
        <div ref={mainRef} className="h-full w-full overflow-hidden">
          <div className="flex h-full touch-pan-y">
            {gallery.map((src, index) => {
              const isCurrent = selectedIndex === index;
              return (
                <div key={`${src}-${index}`} className="relative h-full min-w-0 flex-[0_0_100%]">
                  <ControlledImageZoom
                    isZoomed={isCurrent && isZoomed}
                    onZoomChange={(zoomed) => {
                      if (isCurrent) setIsZoomed(zoomed);
                    }}
                    zoomMargin={24}
                    a11yNameButtonZoom="Ampliar imagen para inspeccionar finura de vellón y textura"
                    a11yNameButtonUnzoom="Cerrar ampliación"
                    wrapElement="div"
                  >
                    <Image
                      src={src}
                      alt={`${product.name} — imagen ${index + 1} de ${gallery.length}`}
                      fill
                      priority={index === 0}
                      sizes="(max-width: 1024px) 100vw, 640px"
                      unoptimized={src.startsWith("https://")}
                      className="object-cover select-none cursor-zoom-in"
                      draggable={false}
                    />
                  </ControlledImageZoom>
                </div>
              );
            })}
          </div>
        </div>

        {/* Controles de navegación */}
        {gallery.length > 1 ? (
          <>
            <button
              type="button"
              onClick={scrollPrev}
              aria-label="Imagen anterior"
              className="absolute top-1/2 left-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow-md backdrop-blur-sm transition-all hover:bg-primary hover:text-white dark:bg-card/90 dark:text-foreground"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label="Imagen siguiente"
              className="absolute top-1/2 right-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow-md backdrop-blur-sm transition-all hover:bg-primary hover:text-white dark:bg-card/90 dark:text-foreground"
            >
              <ChevronRight size={18} />
            </button>

            {/* Contador de fotos móvil */}
            <div className="absolute bottom-3 left-3 z-10 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm sm:hidden">
              {selectedIndex + 1} / {gallery.length}
            </div>
          </>
        ) : null}

        {/* Botón de zoom fluido tipo Medium */}
        <button
          type="button"
          onClick={() => setIsZoomed(true)}
          aria-label="Ampliar la imagen con zoom"
          title="Ampliar detalle"
          className="group/zoom absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-bold text-[#17251c] shadow-md backdrop-blur-sm transition-all hover:bg-primary hover:text-white dark:bg-card/95 dark:text-foreground dark:hover:bg-primary dark:hover:text-white"
        >
          <ZoomIn size={15} className="text-primary transition-transform group-hover/zoom:scale-110 group-hover/zoom:text-white dark:text-[#78c895]" />
          <span className="hidden sm:inline">Inspeccionar vellón</span>
        </button>
      </div>
    </div>
  );
}
