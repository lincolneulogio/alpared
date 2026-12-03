"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { ImageZoom } from "@/components/ui/ImageZoom";

const arrowClass =
  "absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:bg-black/60 focus:opacity-100";

export function ProductGallery({ name, images }: { name: string; images: string[] }) {
  const [activeImage, setActiveImage] = useState(0);
  const [mainEmblaRef, mainEmblaApi] = useEmblaCarousel({ loop: false });
  const [thumbEmblaRef, thumbEmblaApi] = useEmblaCarousel({ containScroll: "keepSnaps", dragFree: true });

  const onSelect = useCallback(() => {
    if (!mainEmblaApi) return;
    const index = mainEmblaApi.selectedScrollSnap();
    setActiveImage(index);
    thumbEmblaApi?.scrollTo(index);
  }, [mainEmblaApi, thumbEmblaApi]);

  useEffect(() => {
    if (!mainEmblaApi) return;
    mainEmblaApi.on("select", onSelect);
    mainEmblaApi.on("reInit", onSelect);
    return () => {
      mainEmblaApi.off("select", onSelect);
      mainEmblaApi.off("reInit", onSelect);
    };
  }, [mainEmblaApi, onSelect]);

  return (
    <div className="space-y-3">
      <div className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#eef0ec] dark:bg-muted">
        <div ref={mainEmblaRef} className="h-full w-full overflow-hidden">
          <div className="flex h-full w-full">
            {images.map((src, index) => (
              <div key={`${src}-${index}`} className="relative h-full w-full shrink-0 grow-0 basis-full">
                <ImageZoom wrapElement="div" zoomMargin={24}>
                  <Image
                    src={src || "/images/auth-hero.jpg"}
                    alt={`${name}, imagen ${index + 1} de ${images.length}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    unoptimized={src.startsWith("https://")}
                    className="object-cover cursor-zoom-in"
                    priority={index === 0}
                  />
                </ImageZoom>
              </div>
            ))}
          </div>
        </div>

        {images.length > 1 ? (
          <>
            <button type="button" onClick={() => mainEmblaApi?.scrollPrev()} aria-label="Imagen anterior" className={`${arrowClass} left-2`}>
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={() => mainEmblaApi?.scrollNext()} aria-label="Siguiente imagen" className={`${arrowClass} right-2`}>
              <ChevronRight size={16} />
            </button>
            <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              {activeImage + 1} / {images.length}
            </span>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div ref={thumbEmblaRef} className="overflow-hidden pb-1" aria-label="Galería de imágenes">
          <div className="flex gap-2">
            {images.map((src, index) => (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => mainEmblaApi?.scrollTo(index)}
                aria-label={`Ver imagen ${index + 1}`}
                aria-pressed={activeImage === index}
                className={`relative h-16 w-20 shrink-0 grow-0 basis-20 overflow-hidden rounded-lg border-2 transition-all ${
                  activeImage === index ? "border-primary ring-2 ring-primary/20" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={src} alt="" fill sizes="80px" unoptimized={src.startsWith("https://")} className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
