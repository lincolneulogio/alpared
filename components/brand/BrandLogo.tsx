import Image from "next/image";
import { cn } from "@/lib/utils";

export const BRAND_LOGO_SRC = "/emblema-puca-punta.png";
/** Proporción real del emblema 1536x1024. */
const LOGO_RATIO = 1536 / 1024;

type BrandLogoProps = {
  /** Altura en px; el ancho se calcula solo para no deformar. */
  size?: number;
  className?: string;
  priority?: boolean;
};

/**
 * Emblema andino (ovino + camélido) SIN fondo.
 * Transparente: sin bg, sin recorte circular, sin object-cover.
 */
export function BrandLogo({ size = 40, className, priority = false }: BrandLogoProps) {
  const width = Math.round(size * LOGO_RATIO);
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center bg-transparent", className)}
      style={{ width, height: size }}
    >
      <Image
        src={BRAND_LOGO_SRC}
        alt=""
        width={width * 2}
        height={size * 2}
        priority={priority}
        className="h-full w-full bg-transparent object-contain"
        sizes={`${width}px`}
      />
    </span>
  );
}
