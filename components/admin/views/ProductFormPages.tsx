"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { GhostButton, PrimaryButton } from "@/components/admin";
import { itemNoun } from "@/lib/catalog/terminology";
import { ImagesStep } from "@/components/admin/views/catalog/form/ImagesStep";
import { InfoStep } from "@/components/admin/views/catalog/form/InfoStep";
import { PriceStep } from "@/components/admin/views/catalog/form/PriceStep";
import { PublishStep } from "@/components/admin/views/catalog/form/PublishStep";
import {
  buildProductInput,
  canContinueFrom,
  initialDraft,
  type DraftSetter,
  type ProductDraft,
} from "@/components/admin/views/catalog/form/productDraft";
import { useProductImageUpload } from "@/components/admin/views/catalog/form/useProductImageUpload";
import type { Category, Product, ProductInput, Supplier } from "@/components/admin/views/catalog/types";
import { useEnsuredId } from "@/components/admin/views/catalog/useEnsuredId";
import { noStore, requestJson } from "@/lib/admin/client-request";

type ProductPricing = { fixedCostsCents: number; logisticsPerAnimalCents: number; incomeTaxRate: number };

type ProductFormPagesProps = {
  product?: Product;
  categories: Category[];
  suppliers: Supplier[];
  /** Proveedor preseleccionado al crear un artículo nuevo. */
  defaultSupplierId?: string;
  busy: boolean;
  onClose: () => void;
  onSave: (input: ProductInput) => void;
};

const pages = ["Información", "Precio", "Imágenes", "Publicación"];
const barClass =
  "border-[#eef0ec] dark:border-border bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-sm px-6 py-4";

export function ProductFormPages({ product, categories, suppliers, defaultSupplierId, busy, onClose, onSave }: ProductFormPagesProps) {
  const [page, setPage] = useState(0);
  const [pricing, setPricing] = useState<ProductPricing | null>(null);
  const [pricingError, setPricingError] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(() => initialDraft(product, categories, defaultSupplierId));
  const ensureProductId = useEnsuredId(product?.id);
  const noun = itemNoun(draft.type);

  useEffect(() => {
    let active = true;
    void requestJson<ProductPricing>("/api/admin/catalog/products/pricing", noStore, "No se pudieron cargar los parámetros financieros")
      .then((data) => { if (active) setPricing(data); })
      .catch(() => { if (active) setPricingError(true); });
    return () => { active = false; };
  }, []);

  const set: DraftSetter = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const { uploadError, isUploading, uploadImages } = useProductImageUpload(
    draft.imageGallery.length,
    noun,
    ensureProductId,
    (update) => setDraft((current) => ({ ...current, imageGallery: update(current.imageGallery) })),
  );

  const locked = busy || isUploading;
  const canContinue = canContinueFrom(page, draft);

  return (
    <div className="fixed inset-0 z-50 bg-black/20 dark:bg-black/40 backdrop-blur-sm">
      <div className="absolute right-0 top-0 h-screen w-full max-w-2xl overflow-y-auto bg-white dark:bg-[#0a0a0a] shadow-2xl">
        <div className={`sticky top-0 border-b ${barClass} flex items-center justify-between`}>
          <div>
            <p className="text-[11px] font-bold text-primary dark:text-[#78c895] tracking-widest uppercase">Paso {page + 1} de {pages.length}</p>
            <h2 className="mt-1 text-xl font-bold text-[#17251c] dark:text-white">{pages[page]}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-[#f3f5f1] dark:hover:bg-zinc-900 transition-colors">
            <X size={20} className="text-[#66736a] dark:text-muted-foreground" />
          </button>
        </div>

        <div className="px-6 py-6">
          {page === 0 && (
            <InfoStep draft={draft} set={set} noun={noun} categories={categories} suppliers={suppliers} currentCategoryId={product?.categoryId} />
          )}
          {page === 1 && <PriceStep draft={draft} set={set} noun={noun} isNew={!product} pricing={pricing} pricingError={pricingError} />}
          {page === 2 && (
            <ImagesStep draft={draft} set={set} busy={busy} isUploading={isUploading} uploadError={uploadError} onUpload={(e) => void uploadImages(e)} />
          )}
          {page === 3 && <PublishStep draft={draft} set={set} noun={noun} categories={categories} />}
        </div>

        <div className={`sticky bottom-0 border-t ${barClass} flex items-center justify-between gap-3`}>
          <div className="flex items-center gap-2">
            <GhostButton onClick={onClose} disabled={locked} className="px-4 py-2">
              Cancelar
            </GhostButton>
          </div>
          <div className="flex gap-2">
            {page > 0 && (
              <GhostButton type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={locked} className="px-3 py-2">
                <ArrowLeft size={16} />
              </GhostButton>
            )}
            {page < pages.length - 1 ? (
              <PrimaryButton type="button" onClick={() => setPage((p) => Math.min(pages.length - 1, p + 1))} disabled={!canContinue || locked} className="px-4 py-2">
                Siguiente <ArrowRight size={16} />
              </PrimaryButton>
            ) : (
              <PrimaryButton type="button" disabled={!canContinue || locked} onClick={() => onSave(buildProductInput(ensureProductId(), draft))} className="px-4 py-2">
                {busy ? "Guardando…" : `Guardar ${noun}`}
              </PrimaryButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
