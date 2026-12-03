"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, CircleOff, Pencil } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { toast } from "sonner";

import { AdminCard, GhostButton, PrimaryButton } from "@/components/admin";
import { type Category, type Product, type ProductInput, type Supplier } from "@/components/admin/views/CatalogProductsView";
import { ProductFormPages } from "@/components/admin/views/ProductFormPages";
import { ProductVariantsPanel } from "@/components/admin/views/ProductVariantsPanel";
import { formatPEN } from "@/lib/currency";
import { itemNoun } from "@/lib/catalog/terminology";
import { PRODUCT_TYPE_LABELS } from "@/lib/catalog/product-types";
import { ImageZoom } from "@/components/ui/ImageZoom";

const typeLabels = PRODUCT_TYPE_LABELS;

export function CatalogProductDetailView({ base, productId }: { base: "/panel" | "/staff" | "/superadmin"; productId: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [error, setError] = useState("");
  const [variantStock, setVariantStock] = useState<number | null>(null);

  const [mainEmblaRef, mainEmblaApi] = useEmblaCarousel({ loop: false });
  const [thumbEmblaRef, thumbEmblaApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  const onSelect = useCallback(() => {
    if (!mainEmblaApi) return;
    const index = mainEmblaApi.selectedScrollSnap();
    setActiveImage(index);
    thumbEmblaApi?.scrollTo(index);
  }, [mainEmblaApi, thumbEmblaApi]);

  useEffect(() => {
    if (!mainEmblaApi) return;
    onSelect();
    mainEmblaApi.on("select", onSelect);
    mainEmblaApi.on("reInit", onSelect);
    return () => {
      mainEmblaApi.off("select", onSelect);
      mainEmblaApi.off("reInit", onSelect);
    };
  }, [mainEmblaApi, onSelect]);

  const onThumbClick = useCallback(
    (index: number) => {
      if (!mainEmblaApi) return;
      mainEmblaApi.scrollTo(index);
    },
    [mainEmblaApi]
  );

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const [productResponse, categoryResponse, supplierResponse] = await Promise.all([
        fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}`, { cache: "no-store" }),
        fetch("/api/admin/catalog/categories", { cache: "no-store" }),
        fetch("/api/admin/suppliers", { cache: "no-store" }),
      ]);
      const [productData, categoryData, supplierData] = await Promise.all([
        productResponse.json(),
        categoryResponse.json(),
        supplierResponse.json(),
      ]);
      if (!productResponse.ok) throw new Error(productData.error ?? "No se pudo cargar el artículo");
      if (!categoryResponse.ok) throw new Error(categoryData.error ?? "No se pudieron cargar las categorías");
      if (!supplierResponse.ok) throw new Error(supplierData.error ?? "No se pudieron cargar los proveedores");
      setProduct(productData);
      setActiveImage(0);
      setCategories(categoryData);
      setSuppliers(supplierData);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cargar el artículo");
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
    try {
      const response = await fetch("/api/admin/catalog/products", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el artículo");
      toast.success("Cambios guardados", { description: input.name });
      setEditing(false);
      await loadProduct();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo guardar el artículo");
    } finally {
      setBusy(false);
    }
  }

  if (loading && !product) {
    return <p className="rounded-xl bg-white p-8 text-center text-sm text-[#66736a] shadow-sm dark:bg-card dark:text-muted-foreground">Cargando artículo…</p>;
  }

  if (!product) {
    return (
      <div className="space-y-4">
        {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        <GhostButton onClick={() => { void loadProduct(); }}>Reintentar</GhostButton>
        <Link href={`${base}/catalogo`} className="ml-3 text-sm font-bold text-primary hover:underline">Volver al catálogo</Link>
      </div>
    );
  }

  const imageGallery = product.imageGallery?.length ? product.imageGallery : [product.imageSrc];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`${base}/catalogo`} className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">
          <ArrowLeft size={16} /> Volver al catálogo
        </Link>
        <PrimaryButton onClick={() => { setError(""); setEditing(true); }}><Pencil size={15} /> Editar {itemNoun(product.type)}</PrimaryButton>
      </div>

      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      <AdminCard>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-3">
            <div className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#eef0ec] dark:bg-muted">
              <div ref={mainEmblaRef} className="h-full w-full overflow-hidden">
                <div className="flex h-full w-full">
                  {imageGallery.map((src, index) => (
                    <div key={`${src}-${index}`} className="relative h-full w-full shrink-0 grow-0 basis-full">
                      <ImageZoom wrapElement="div" zoomMargin={24}>
                        <Image
                          src={src || "/images/auth-hero.jpg"}
                          alt={`${product.name}, imagen ${index + 1} de ${imageGallery.length}`}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          unoptimized={src.startsWith("https://")}
                          className="object-cover cursor-zoom-in"
                          priority={index === 0}
                        />
                      </ImageZoom>
                    </div>
                  ))}
                </div>
              </div>

              {imageGallery.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => mainEmblaApi?.scrollPrev()}
                    aria-label="Imagen anterior"
                    className="absolute top-1/2 left-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:bg-black/60 focus:opacity-100"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => mainEmblaApi?.scrollNext()}
                    aria-label="Siguiente imagen"
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:bg-black/60 focus:opacity-100"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    {activeImage + 1} / {imageGallery.length}
                  </span>
                </>
              ) : null}
            </div>

            {imageGallery.length > 1 ? (
              <div ref={thumbEmblaRef} className="overflow-hidden pb-1" aria-label="Galería de imágenes">
                <div className="flex gap-2">
                  {imageGallery.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      onClick={() => onThumbClick(index)}
                      aria-label={`Ver imagen ${index + 1}`}
                      aria-pressed={activeImage === index}
                      className={`relative h-16 w-20 shrink-0 grow-0 basis-20 overflow-hidden rounded-lg border-2 transition-all ${
                        activeImage === index ? "border-primary ring-2 ring-primary/20" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image src={src} alt="" fill sizes="80px" unoptimized={src.startsWith("https://")} className="object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${product.isActive ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-gray-100 text-gray-700 dark:bg-muted dark:text-muted-foreground"}`}>
                {product.isActive ? <CheckCircle2 size={13} /> : <CircleOff size={13} />}
                {product.isActive ? "Activo" : "Inactivo"}
              </span>
              <span className="rounded-full bg-[#f3f5f1] px-2.5 py-1 text-xs font-semibold text-[#66736a] dark:bg-muted dark:text-muted-foreground">{typeLabels[product.type]}</span>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#929b94]">Código: {product.id}</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-[#17251c] dark:text-white">{product.name}</h2>
            <p className="mt-2 text-sm text-[#66736a] dark:text-muted-foreground">Categoría: <span className="font-semibold text-[#17251c] dark:text-foreground">{product.categoryName}</span></p>
            <p className="mt-5 font-heading text-3xl font-extrabold text-primary">{formatPEN(product.priceCents / 100)}{product.unit ? <span className="ml-1 text-base font-semibold">/ {product.unit}</span> : null}</p>
            <p className="mt-2 text-xs font-semibold text-[#66736a] dark:text-muted-foreground">{product.availability === "disponible" ? "Disponible" : "Bajo pedido"}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#f8faf6] p-3 dark:bg-[#17211a]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#929b94]">Stock</p>
                <p className="mt-1 text-lg font-bold">{variantStock ?? product.stock}</p>
                <p className="text-[11px] text-[#66736a] dark:text-muted-foreground">{variantStock === null ? "Stock general" : "Suma de variantes activas"}</p>
              </div>
              <div className="rounded-xl bg-[#f8faf6] p-3 dark:bg-[#17211a]"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#929b94]">Orden</p><p className="mt-1 text-lg font-bold">{product.sortOrder}</p></div>
            </div>
            <div className="mt-6 border-t border-[#eef0ec] pt-5 dark:border-border">
              <h3 className="text-sm font-bold">Descripción</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#475467] dark:text-muted-foreground">{product.description}</p>
            </div>
          </div>
        </div>
      </AdminCard>

      <ProductVariantsPanel productId={product.id} base={base} onSellableChange={setVariantStock} />

      {editing ? <ProductFormPages product={product} categories={categories} suppliers={suppliers} busy={busy} onClose={() => setEditing(false)} onSave={saveProduct} /> : null}
    </div>
  );
}
