import { useState } from "react";

import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { optimizeImageToWebP } from "@/lib/images/optimize-image";
import { useUploadThing } from "@/lib/uploadthing";

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif"] as const;
/** Límite antes de optimizar; tras pasar a WebP el servidor acepta hasta 4 MB. */
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export type ImageUploadStatus = "idle" | "optimizing" | "uploading";

/** Valida en el navegador lo mínimo para dar un aviso inmediato; el servidor vuelve a validar. */
export function imageFileError(file: File): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Formato no permitido. Sube una imagen JPG, PNG, WebP o AVIF.";
  }
  if (file.size > MAX_SOURCE_BYTES) return "La imagen supera los 10 MB. Elige una más liviana.";
  return null;
}

/** Optimiza a WebP y sube una sola imagen a la ruta de UploadThing indicada. */
export function useImageUpload(
  endpoint: keyof OurFileRouter,
  resourceId: () => string,
  onUploaded: (url: string) => void,
) {
  const [error, setError] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  const { startUpload, isUploading } = useUploadThing(endpoint, {
    onClientUploadComplete: (files) => {
      const url = files.find((file) => file.ufsUrl)?.ufsUrl;
      if (url) onUploaded(url);
      else setError("La subida terminó sin devolver la imagen. Inténtalo de nuevo.");
    },
    onUploadError: (cause) => setError(cause.message || "No se pudo subir la imagen."),
  });

  const upload = async (file: File): Promise<void> => {
    const invalid = imageFileError(file);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError("");
    setOptimizing(true);
    try {
      const webp = await optimizeImageToWebP(file, { quality: 0.88 });
      setOptimizing(false);
      await startUpload([webp], { resourceId: resourceId() });
    } catch (cause) {
      setOptimizing(false);
      setError(cause instanceof Error ? cause.message : "No se pudo procesar la imagen.");
    }
  };

  const status: ImageUploadStatus = optimizing ? "optimizing" : isUploading ? "uploading" : "idle";
  return { upload, status, error, clearError: () => setError("") };
}
