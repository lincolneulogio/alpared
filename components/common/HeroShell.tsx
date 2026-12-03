import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Portada de página: foto a sangre con encuadre estable, sombra interior y
 * capas de luz para que el texto siempre se lea, haya poco o mucho contenido.
 *
 * - `size="xl"`: páginas del menú (Catálogo, Comparar, Nosotros, Contacto).
 * - `size="lg"`: portadas de categoría (Ovinos, Camélidos).
 * - `size="md"`: portadas internas (carrito, checkout, FAQ, legales, Mi cuenta).
 */
export function HeroShell({
  image,
  alt = "",
  label,
  size = "lg",
  focus = "center 42%",
  children,
}: {
  image: string;
  alt?: string;
  label: string;
  size?: HeroSize;
  /** Punto de la foto que debe quedar visible (CSS object-position). */
  focus?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        "hero-shell relative isolate flex overflow-hidden bg-[#0b1f14]",
        HERO_HEIGHT[size]
      )}
    >
      {/* Foto con acercamiento lento al cargar */}
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        <Image
          src={image}
          alt={alt}
          fill
          priority
          unoptimized={image.startsWith("https://")}
          sizes="100vw"
          style={{ objectPosition: focus }}
          className="animate-hero-drift object-cover"
        />
      </div>

      <HeroOverlays />

      <div
        className={cn(
          "hero-copy relative mx-auto flex w-full max-w-7xl flex-col justify-center px-4 sm:px-6",
          HERO_PADDING[size]
        )}
      >
        {children}
      </div>
    </section>
  );
}

export type HeroSize = "md" | "lg" | "xl";

const HERO_HEIGHT: Record<HeroSize, string> = {
  xl: "min-h-[460px] sm:min-h-[540px] lg:min-h-[600px]",
  lg: "min-h-[360px] sm:min-h-[420px] lg:min-h-[460px]",
  md: "min-h-[260px] sm:min-h-[300px] lg:min-h-[320px]",
};

const HERO_PADDING: Record<HeroSize, string> = {
  xl: "py-14 sm:py-20",
  lg: "py-12 sm:py-16",
  md: "py-10 sm:py-12",
};

/**
 * Capas que dan lectura y profundidad a la foto: degradado lateral con tono
 * andino, base y techo, luz de atardecer, sombra interior, grano y filo dorado.
 * Va después de la imagen y antes del contenido.
 */
export function HeroOverlays() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06140c]/88 via-[#06140c]/50 to-transparent sm:via-[#06140c]/35" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_90%_at_12%_70%,rgba(235,166,26,0.22),transparent_60%)] mix-blend-screen" />
      <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_10px_rgba(0,0,0,0.45),inset_0_-50px_70px_-30px_rgba(0,0,0,0.55)]" />
      <div aria-hidden className="hero-grain pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
    </>
  );
}

/** Etiqueta dorada sobre el título de una portada. */
export function HeroEyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 inline-flex items-center gap-2 self-start rounded-full border border-accent/30 bg-black/30 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-accent uppercase backdrop-blur-md [text-shadow:none]">
      <span aria-hidden className="relative flex h-1.5 w-1.5">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/60" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
      </span>
      {children}
    </p>
  );
}

/** Subrayado dorado bajo el título. */
export function HeroRule() {
  return <span aria-hidden className="mt-5 block h-[3px] w-12 rounded-full bg-gradient-to-r from-accent to-accent/30" />;
}
