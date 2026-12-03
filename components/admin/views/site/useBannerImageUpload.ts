import { useRef, useState } from "react";

import { optimizeImageToWebP } from "@/lib/images/optimize-image";
import { useUploadThing } from "@/lib/uploadthing";

/** Optimiza a WebP y sube la imagen del banner; devuelve la URL subida vía `onUploaded`. */
export function useBannerImageUpload(initialId: string, onUploaded: (url: string) => void) {
  const [uploadError, setUploadError] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const bannerIdRef = useRef(initialId);

  const ensureBannerId = () => {
    if (!bannerIdRef.current) bannerIdRef.current = crypto.randomUUID().replaceAll("-", "");
    return bannerIdRef.current;
  };

  const { startUpload, isUploading } = useUploadThing("bannerImage", {
    onClientUploadComplete: (files) => {
      const uploadedImage = files.find((file) => file.ufsUrl)?.ufsUrl;
      if (uploadedImage) onUploaded(uploadedImage);
      setUploadError("");
    },
    onUploadError: (error) => setUploadError(error.message),
  });

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setUploadError("");
    setIsOptimizing(true);
    try {
      const webpFile = await optimizeImageToWebP(file, { quality: 0.88 });
      setIsOptimizing(false);
      await startUpload([webpFile], { resourceId: ensureBannerId() });
    } catch (cause) {
      setIsOptimizing(false);
      setUploadError(cause instanceof Error ? cause.message : "No se pudo procesar la imagen.");
    }
  };

  return { uploadError, isOptimizing, isUploading, uploadImage, ensureBannerId };
}
