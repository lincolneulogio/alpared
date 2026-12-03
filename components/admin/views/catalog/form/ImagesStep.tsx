import { useRef } from "react";
import Image from "next/image";
import { Trash2, Upload } from "lucide-react";
import { adminInput } from "@/components/admin";
import { PRODUCT_TYPE_LABELS, SELLABLE_PRODUCT_TYPES, type SellableProductType } from "@/lib/catalog/product-types";
import { Field as FormField } from "@/components/admin/ui/fields";
import { MAX_IMAGES, type DraftSetter, type ProductDraft } from "./productDraft";

type ImagesStepProps = {
  draft: ProductDraft;
  set: DraftSetter;
  busy: boolean;
  isUploading: boolean;
  uploadError: string;
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

function isSellableType(value: string): value is SellableProductType {
  return SELLABLE_PRODUCT_TYPES.some((type) => type === value);
}

export function ImagesStep({ draft, set, busy, isUploading, uploadError, onUpload }: ImagesStepProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const gallery = draft.imageGallery;

  return (
    <div className="space-y-4">
      <FormField
        label="Tipo"
        hint="Clasificación general: los animales vivos se muestran como «ejemplares» y el resto como «productos». Ayuda a los clientes a filtrar en la tienda."
      >
        <select value={draft.type} onChange={(e) => { if (isSellableType(e.target.value)) set("type", e.target.value); }} className={`${adminInput} mt-2`}>
          {SELLABLE_PRODUCT_TYPES.map((value) => (
            <option key={value} value={value}>
              {PRODUCT_TYPE_LABELS[value]}
            </option>
          ))}
        </select>
      </FormField>

      <div className="rounded-xl border border-dashed border-[#c9cfcb] p-4 dark:border-border">
        <p className="text-[12.5px] font-bold">Imágenes *</p>
        <p className="mb-3 mt-1 text-[11.5px] leading-snug text-[#66736a] dark:text-muted-foreground">Fotos que verá el cliente, hasta 8. La primera es la portada que aparece en el catálogo; puedes cambiarla con «Usar de portada».</p>
        <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" multiple className="sr-only" disabled={isUploading || busy} onChange={onUpload} />
        <button type="button" disabled={isUploading || busy || gallery.length >= MAX_IMAGES} onClick={() => imageInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-[12px] font-bold text-white hover:bg-primary-hover disabled:opacity-60">
          <Upload size={14} /> {isUploading ? "Subiendo…" : "Subir imágenes"}
        </button>
        {uploadError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{uploadError}</p>}

        {gallery.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((src, idx) => (
              <li key={`${src}-${idx}`} className="overflow-hidden rounded-xl border border-[#e8ece6] dark:border-border">
                <div className="relative aspect-square bg-[#eef0ec] dark:bg-muted">
                  <Image src={src} alt={`Imagen ${idx + 1}`} fill sizes="180px" unoptimized={src.startsWith("https://")} className="object-cover" />
                  {idx === 0 && <span className="absolute top-2 left-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">Portada</span>}
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  {idx > 0 ? (
                    <button type="button" onClick={() => set("imageGallery", [gallery[idx], ...gallery.filter((_, i) => i !== idx)])} className="text-[10px] font-bold text-primary hover:underline">
                      Usar de portada
                    </button>
                  ) : (
                    <span className="text-[10px] font-semibold text-[#66736a]">Principal</span>
                  )}
                  <button type="button" onClick={() => set("imageGallery", gallery.filter((_, i) => i !== idx))} className="rounded-md p-1.5 text-red-600 hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
