"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";

import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { cn } from "@/lib/utils";
import { ACCEPTED_IMAGE_TYPES, useImageUpload } from "./useImageUpload";

type ImageUploadFieldProps = {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  endpoint: keyof OurFileRouter;
  /** Carpeta del recurso en UploadThing (letras, números, - y _). */
  resourceId: () => string;
  disabled?: boolean;
  /** Avisa mientras se optimiza o sube, para bloquear el guardado. */
  onBusyChange?: (busy: boolean) => void;
};

const STATUS_TEXT = { optimizing: "Optimizando imagen…", uploading: "Subiendo imagen…" } as const;

export function ImageUploadField({
  label, hint, value, onChange, endpoint, resourceId, disabled = false, onBusyChange,
}: ImageUploadFieldProps): React.JSX.Element {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { upload, status, error, clearError } = useImageUpload(endpoint, resourceId, onChange);
  const busy = status !== "idle";
  const locked = disabled || busy;

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file && !locked) void upload(file);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-[12.5px] font-bold">{label}</label>
      {hint ? <p className="text-[11.5px] text-muted-foreground">{hint}</p> : null}
      <div
        onDragOver={(event) => { event.preventDefault(); if (!locked) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); pick(event.dataTransfer.files); }}
        className={cn(
          "flex items-center gap-4 rounded-lg border border-dashed p-3 transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-[#dce3da] dark:border-border",
        )}
      >
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f4f6f0] dark:bg-[#1d2921]">
          {value ? (
            <Image src={value} alt="Vista previa" fill sizes="80px" unoptimized={value.startsWith("https://")} className="object-cover" />
          ) : (
            <ImagePlus size={24} className="text-[#929b94]" aria-hidden />
          )}
          {busy ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Loader2 size={20} className="animate-spin text-white" aria-hidden />
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-[11.5px] text-muted-foreground" aria-live="polite">
            {busy ? STATUS_TEXT[status] : "Arrastra una imagen aquí o elige un archivo. JPG, PNG, WebP o AVIF, hasta 10 MB."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={locked}
              onClick={() => { clearError(); inputRef.current?.click(); }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3da] px-3 py-1.5 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-border"
            >
              <Upload size={14} aria-hidden /> {value ? "Cambiar imagen" : "Subir imagen"}
            </button>
            {value ? (
              <button
                type="button"
                disabled={locked}
                onClick={() => { clearError(); onChange(""); }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3da] px-3 py-1.5 text-xs font-bold text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-border dark:text-red-300"
              >
                <Trash2 size={14} aria-hidden /> Quitar
              </button>
            ) : null}
          </div>
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          disabled={locked}
          onChange={(event) => { pick(event.currentTarget.files); event.currentTarget.value = ""; }}
        />
      </div>
      {error ? <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p> : null}
    </div>
  );
}
