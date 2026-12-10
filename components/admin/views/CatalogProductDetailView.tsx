"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { toast } from "sonner";

import { AdminCard, GhostButton, PrimaryButton } from "@/components/admin";
import { ErrorAlert } from "@/components/admin/views/catalog/ErrorAlert";
import { ProductGallery } from "@/components/admin/views/catalog/ProductGallery";
import { ProductSummary } from "@/components/admin/views/catalog/ProductSummary";
import { errorMessage, noStore, requestJson } from "@/lib/admin/client-request";
import { PRODUCTS_ENDPOINT, loadWithReferences, patchProduct } from "@/components/admin/views/catalog/productApi";
import type { Category, Product, ProductInput, Supplier } from "@/components/admin/views/catalog/types";
import { ProductFormPages } from "@/components/admin/views/ProductFormPages";
import { ProductVariantsPanel } from "@/components/admin/views/ProductVariantsPanel";
import { ProductCertificatesPanel } from "@/components/admin/views/catalog/ProductCertificatesPanel";
import { adminHref } from "@/lib/admin/navigation";
import { itemNoun } from "@/lib/catalog/terminology";

export function CatalogProductDetailView({ productId }: { productId: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [variantStock, setVariantStock] = useState<number | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    const fallback = "No se pudo cargar el artículo";
    try {
      const data = await loadWithReferences(
        requestJson<Product>(`${PRODUCTS_ENDPOINT}/${encodeURIComponent(productId)}`, noStore, fallback),
      );
      setProduct(data.main);
      setCategories(data.categories);
      setSuppliers(data.suppliers);
      setError("");
    } catch (cause) {
      setError(errorMessage(cause, fallback));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  async function saveProduct(input: ProductInput) {
    setBusy(true);
    setError("");
    const fallback = "No se pudo guardar el artículo";
    try {
      await patchProduct(input, fallback);
      toast.success("Cambios guardados", { description: input.name });
      setEditing(false);
      await loadProduct();
    } catch (cause) {
      toast.error(errorMessage(cause, fallback));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !product) {
    return <p className="rounded-xl bg-white p-8 text-center text-sm text-[#66736a] shadow-sm dark:bg-card dark:text-muted-foreground">Cargando artículo…</p>;
  }

  const catalogHref = adminHref("/catalogo");

  if (!product) {
    return (
      <div className="space-y-4">
        {error ? <ErrorAlert>{error}</ErrorAlert> : null}
        <GhostButton onClick={() => { void loadProduct(); }}>Reintentar</GhostButton>
        <Link href={catalogHref} className="ml-3 text-sm font-bold text-primary hover:underline">Volver al catálogo</Link>
      </div>
    );
  }

  const imageGallery = product.imageGallery?.length ? product.imageGallery : [product.imageSrc];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={catalogHref} className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">
          <ArrowLeft size={16} /> Volver al catálogo
        </Link>
        <PrimaryButton onClick={() => { setError(""); setEditing(true); }}><Pencil size={15} /> Editar {itemNoun(product.type)}</PrimaryButton>
      </div>

      {error ? <ErrorAlert>{error}</ErrorAlert> : null}

      <AdminCard>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <ProductGallery name={product.name} images={imageGallery} />
          <ProductSummary product={product} variantStock={variantStock} />
        </div>
      </AdminCard>

      <ProductVariantsPanel productId={product.id} onSellableChange={setVariantStock} />

      <ProductCertificatesPanel productId={product.id} />

      {editing ? <ProductFormPages product={product} categories={categories} suppliers={suppliers} busy={busy} onClose={() => setEditing(false)} onSave={saveProduct} /> : null}
    </div>
  );
}
