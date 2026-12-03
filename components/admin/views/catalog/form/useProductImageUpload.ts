"use client";

import { useState } from "react";
import { useUploadThing } from "@/lib/uploadthing";
import { optimizeImagesToWebP } from "@/lib/images/optimize-image";
import { MAX_IMAGES } from "./productDraft";

type GalleryUpdater = (update: (current: string[]) => string[]) => void;

export function useProductImageUpload(
  galleryLength: number,
  noun: string,
  ensureProductId: () => string,
  updateGallery: GalleryUpdater,
) {
  const [uploadError, setUploadError] = useState("");
  const { startUpload, isUploading } = useUploadThing("productImage", {
    onClientUploadComplete: (files) => {
      const uploaded = files.map((file) => file.ufsUrl).filter((url): url is string => Boolean(url));
      if (uploaded.length === 0) return;
      updateGallery((current) => [...current, ...uploaded].slice(0, MAX_IMAGES));
      setUploadError("");
    },
    onUploadError: (error) => setUploadError(error.message),
  });

  const uploadImages = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;
    if (files.length + galleryLength > MAX_IMAGES) {
      setUploadError(`Puedes agregar hasta ${MAX_IMAGES} imágenes por ${noun}.`);
      return;
    }
    setUploadError("");
    const optimized = await optimizeImagesToWebP(files, { quality: 0.88 });
    await startUpload(optimized, { resourceId: ensureProductId() });
  };

  return { uploadError, isUploading, uploadImages };
}
