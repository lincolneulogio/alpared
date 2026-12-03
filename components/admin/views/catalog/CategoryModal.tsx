"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { AdminModal, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { useUploadThing } from "@/lib/uploadthing";
import { optimizeImageToWebP } from "@/lib/images/optimize-image";
import { errorMessage } from "@/lib/admin/client-request";
import type { CategoryInput, CategoryRow } from "./types";
import { useEnsuredId } from "./useEnsuredId";

type CategoryModalProps = {
  category?: CategoryRow;
  busy: boolean;
  onClose: () => void;
  onSave: (input: CategoryInput) => void;
};

export function CategoryModal({ category, busy, onClose, onSave }: CategoryModalProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [imageSrc, setImageSrc] = useState(category?.imageSrc ?? "/images/auth-hero.jpg");
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [uploadError, setUploadError] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const ensureCategoryId = useEnsuredId(category?.id);
  const { startUpload, isUploading } = useUploadThing("categoryImage", {
    onClientUploadComplete: (files) => {
      const uploadedImage = files.find((file) => file.ufsUrl)?.ufsUrl;
      if (uploadedImage) setImageSrc(uploadedImage);
      setUploadError("");
    },
    onUploadError: (error) => setUploadError(error.message),
  });
  const uploadDisabled = busy || isUploading || isOptimizing;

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
      await startUpload([webpFile], { resourceId: ensureCategoryId() });
    } catch (cause) {
      setIsOptimizing(false);
      setUploadError(errorMessage(cause, "No se pudo procesar la imagen."));
    }
  };

  return (
    <AdminModal title={category ? "Editar categoría" : "Nueva categoría"} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            id: ensureCategoryId(),
            name,
            description: description || null,
            imageSrc,
            sortOrder,
            isActive,
          });
        }}
        className="space-y-3"
      >
        <label className="block text-[12.5px] font-bold">
          Nombre *
          <input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Ovinos o Camélidos"
            className={`${adminInput} mt-1.5`}
          />
        </label>
        <label className="block text-[12.5px] font-bold">
          Descripción
          <textarea
            maxLength={1000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className={`${adminInput} mt-1.5 resize-y`}
          />
        </label>
        <div className="space-y-2">
          <label className="block text-[12.5px] font-bold">
            Imagen (sube un archivo o pega una URL)
            <input
              required
              maxLength={1000}
              value={imageSrc}
              onChange={(event) => setImageSrc(event.target.value)}
              className={`${adminInput} mt-1.5`}
            />
          </label>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            aria-label="Seleccionar imagen de categoría"
            className="sr-only"
            disabled={uploadDisabled}
            onChange={(event) => void uploadImage(event)}
          />
          <button
            type="button"
            disabled={uploadDisabled}
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#dce3da] px-3 py-2 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-border"
          >
            <Upload size={14} />{" "}
            {isOptimizing ? "Optimizando a WebP…" : isUploading ? "Subiendo imagen…" : "Subir imagen"}
          </button>
          {uploadError ? (
            <p role="alert" className="text-xs text-red-700">
              {uploadError}
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[12.5px] font-bold">
            Orden
            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(event) => setSortOrder(Number(event.target.value))}
              className={`${adminInput} mt-1.5`}
            />
          </label>
          <label className="flex items-end gap-2 pb-2.5 text-[12.5px] font-bold">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 accent-[#164b2d]"
            />{" "}
            Activa
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose} disabled={busy || isUploading}>
            Cancelar
          </GhostButton>
          <PrimaryButton type="submit" disabled={busy || isUploading}>
            {busy ? "Guardando…" : "Guardar"}
          </PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
