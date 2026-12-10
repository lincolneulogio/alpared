import "server-only";

import { env } from "@/lib/env";

/** Formatos que el generador de imágenes de `next/og` sabe dibujar. */
const DRAWABLE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg"]);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 4000;

export function absoluteImageUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) return src;
  return `${env.NEXT_PUBLIC_APP_URL}${src.startsWith("/") ? "" : "/"}${src}`;
}

/**
 * Descarga la foto del producto como data URL para incrustarla en la imagen para compartir.
 * Devuelve null si no se puede dibujar (formato no soportado, demasiado grande o caída del origen),
 * para que la vista previa se genere igualmente sin foto.
 */
export async function loadDrawableImage(src: string): Promise<string | null> {
  try {
    const response = await fetch(absoluteImageUrl(src), { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
    if (!response.ok || !DRAWABLE_TYPES.has(type)) return null;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_IMAGE_BYTES) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}
