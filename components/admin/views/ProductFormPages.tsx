"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X, Trash2, Upload } from "lucide-react";
import { GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { useUploadThing } from "@/lib/uploadthing";
import { optimizeImagesToWebP } from "@/lib/images/optimize-image";
import { itemNoun, outOfStockLabel } from "@/lib/catalog/terminology";
import { PRODUCT_TYPE_LABELS, SELLABLE_PRODUCT_TYPES, isSellableProductType, type SellableProductType } from "@/lib/catalog/product-types";
import type { Category, Product, ProductInput, Supplier } from "./CatalogProductsView";

type ProductFormPagesProps = {
  product?: Product;
  categories: Category[];
  suppliers: Supplier[];
  busy: boolean;
  onClose: () => void;
  onSave: (input: ProductInput) => void;
};



function Hint({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-[11.5px] font-normal leading-snug text-[#66736a] dark:text-muted-foreground">{children}</span>;
}

export function ProductFormPages({ product, categories, suppliers, busy, onClose, onSave }: ProductFormPagesProps) {
  const [page, setPage] = useState(0);
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [highlightsText, setHighlightsText] = useState((product?.highlights ?? []).join("\n"));
  const [specificationsText, setSpecificationsText] = useState((product?.specifications ?? []).map(({ label, value }) => `${label} | ${value}`).join("\n"));
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories.find((c) => c.isActive)?.id ?? "");
  const [supplierId, setSupplierId] = useState(product?.supplierId ?? "");
  const [price, setPrice] = useState(product ? product.priceCents / 100 : 0);
  const [costPrice, setCostPrice] = useState(product?.costPriceCents ? product.costPriceCents / 100 : null);
  const [unit, setUnit] = useState(product?.unit ?? "");
  const [minOrderQuantity, setMinOrderQuantity] = useState(product?.minOrderQuantity ?? 1);
  const [availability, setAvailability] = useState<"disponible" | "bajo-pedido">(product?.availability ?? "bajo-pedido");
  // Un artículo de un tipo retirado debe pasar a un tipo vigente al editarlo.
  const [type, setType] = useState<SellableProductType>(product && isSellableProductType(product.type) ? product.type : "animal-vivo");
  const noun = itemNoun(type);
  const [imageGallery, setImageGallery] = useState<string[]>(product?.imageGallery?.length ? product.imageGallery : product?.imageSrc ? [product.imageSrc] : []);
  const [sortOrder, setSortOrder] = useState(product?.sortOrder ?? 0);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [uploadError, setUploadError] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const productIdRef = useRef(product?.id ?? "");

  const ensureProductId = () => {
    if (!productIdRef.current) productIdRef.current = crypto.randomUUID().replaceAll("-", "");
    return productIdRef.current;
  };

  const availableCategories = categories && categories.length > 0 ? categories.filter((c) => c.isActive || c.id === product?.categoryId) : categories;
  const pages = ["Información", "Precio", "Imágenes", "Publicación"];

  const { startUpload, isUploading } = useUploadThing("productImage", {
    onClientUploadComplete: (files) => {
      const uploadedImages = files.map((file) => file.ufsUrl).filter((url): url is string => Boolean(url));
      if (uploadedImages.length === 0) return;
      setImageGallery((current) => [...current, ...uploadedImages].slice(0, 8));
      setUploadError("");
    },
    onUploadError: (error) => setUploadError(error.message),
  });

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;
    if (files.length + imageGallery.length > 8) {
      setUploadError(`Puedes agregar hasta 8 imágenes por ${noun}.`);
      return;
    }

    setUploadError("");
    const optimized = await optimizeImagesToWebP(files, { quality: 0.88 });
    await startUpload(optimized, { resourceId: ensureProductId() });
  };

  const priceAtOrBelowCost = costPrice !== null && costPrice > 0 && Math.round(price * 100) <= Math.round(costPrice * 100);
  const minOrderQuantityValid = Number.isInteger(minOrderQuantity) && minOrderQuantity >= 1 && minOrderQuantity <= 10000;
  const canContinue = page === 0 ? name.trim() && description.trim() && categoryId : page === 1 ? Number.isFinite(price) && price >= 0 && !priceAtOrBelowCost && minOrderQuantityValid : imageGallery.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/20 dark:bg-black/40 backdrop-blur-sm">
      <div className="absolute right-0 top-0 h-screen w-full max-w-2xl overflow-y-auto bg-white dark:bg-[#0a0a0a] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 border-b border-[#eef0ec] dark:border-border bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-sm px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-primary dark:text-[#78c895] tracking-widest uppercase">Paso {page + 1} de {pages.length}</p>
            <h2 className="mt-1 text-xl font-bold text-[#17251c] dark:text-white">{pages[page]}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-[#f3f5f1] dark:hover:bg-zinc-900 transition-colors">
            <X size={20} className="text-[#66736a] dark:text-muted-foreground" />
          </button>
        </div>

        {/* Contenido */}
        <div className="px-6 py-6">
          {/* Página 0: Información */}
          {page === 0 && (
            <div className="space-y-4">
              <label className="block text-[12.5px] font-bold">
                Nombre *
                <Hint>Cómo aparecerá el {noun} en la tienda. Usa un nombre claro que el cliente reconozca, por ejemplo la especie y la raza.</Hint>
                <input required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Camélido Huacaya" className={`${adminInput} mt-2`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Descripción *
                <Hint>Texto que el cliente lee en la ficha del {noun}: qué es, para qué sirve y por qué conviene comprarlo.</Hint>
                <textarea required maxLength={5000} rows={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe las características..." className={`${adminInput} mt-2 resize-y`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Categoría *
                <Hint>Sección de la tienda donde se mostrará el {noun}. Las categorías se administran en el menú Categorías.</Hint>
                {categories.length === 0 ? (
                  <div className="mt-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 p-2 text-[12px] text-amber-700 dark:text-amber-300">
                    Cargando categorías...
                  </div>
                ) : (
                  <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${adminInput} mt-2`}>
                    <option value="">-- Selecciona una categoría --</option>
                    {availableCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </label>
              <label className="block text-[12.5px] font-bold">
                Proveedor
                <Hint>A quién le compras este {noun} cuando un cliente hace un pedido. Es un dato interno: el cliente nunca lo ve.</Hint>
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={`${adminInput} mt-2`}>
                  <option value="">Sin asignar</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[12.5px] font-bold">
                Características (una por línea)
                <Hint>Puntos destacados que se muestran como lista en la ficha del {noun}. Opcional.</Hint>
                <textarea maxLength={2400} rows={3} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} placeholder="Origen y genética&#10;Manejo y cuidados" className={`${adminInput} mt-2 resize-y`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Especificaciones (una por línea: campo | valor)
                <Hint>Datos técnicos que se muestran en una tabla, como raza, edad, color o micraje. Separa el nombre del dato y su valor con una barra |. Opcional.</Hint>
                <textarea maxLength={14400} rows={3} value={specificationsText} onChange={(e) => setSpecificationsText(e.target.value)} placeholder="Raza | Corriedale&#10;Edad | 12 meses" className={`${adminInput} mt-2 resize-y`} />
              </label>
            </div>
          )}

          {/* Página 1: Precio */}
          {page === 1 && (
            <div className="space-y-4">
              <label className="block text-[12.5px] font-bold">
                Precio de compra al proveedor (S/)
                <Hint>Cuánto te cobra el proveedor por cada unidad. Es tu costo interno: el cliente nunca lo ve. Opcional, pero sirve para calcular tu ganancia.</Hint>
                <input type="number" min="0" step="0.01" value={costPrice ?? ""} onChange={(e) => setCostPrice(e.target.value ? Number(e.target.value) : null)} className={`${adminInput} mt-2`} placeholder="Ej. 290.00" />
              </label>
              <label className="block text-[12.5px] font-bold">
                Precio de venta al público (S/) *
                <Hint>El precio final que verá y pagará el cliente en la tienda. Es lo que tú, como empresa, cobras por cada unidad.</Hint>
                <input required type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(Number(e.target.value))} className={`${adminInput} mt-2`} />
              </label>
              {costPrice !== null && costPrice > 0 && (
                <div role={priceAtOrBelowCost ? "alert" : undefined} className={`rounded-lg border p-3 ${priceAtOrBelowCost ? "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-900/20" : "border-primary/20 bg-primary/5"}`}>
                  <p className="text-[12px] text-[#475467] dark:text-muted-foreground">
                    <span className="font-bold">Tu ganancia por unidad: </span>
                    <span className={`font-bold ${priceAtOrBelowCost ? "text-red-700 dark:text-red-300" : "text-primary dark:text-[#78c895]"}`}>{formatPEN(price - costPrice)}</span>
                  </p>
                  <p className={`mt-1 text-[11.5px] ${priceAtOrBelowCost ? "font-semibold text-red-700 dark:text-red-300" : "text-[#66736a] dark:text-muted-foreground"}`}>
                    {priceAtOrBelowCost
                      ? `El precio de venta al público debe ser mayor que ${formatPEN(costPrice)}, lo que pagas al proveedor. Corrígelo para continuar.`
                      : "Precio de venta menos precio de compra al proveedor."}
                  </p>
                </div>
              )}
              <label className="block text-[12.5px] font-bold">
                Unidad
                <Hint>En qué se mide el precio: por ejemplo kg, ejemplar u ovillo. Se muestra junto al precio, como «S/ 45.00 / kg».</Hint>
                <input maxLength={40} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, unidad…" className={`${adminInput} mt-2`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Pedido mínimo
                <Hint>La menor cantidad que un cliente puede comprar de este {noun}, en la unidad de arriba. Usa 1 si no hay mínimo. Si el stock es menor que este número, el {noun} no se podrá comprar.</Hint>
                <input type="number" min={1} max={10000} step={1} value={Number.isNaN(minOrderQuantity) ? "" : minOrderQuantity} onChange={(e) => setMinOrderQuantity(e.target.value === "" ? Number.NaN : Number(e.target.value))} aria-invalid={!minOrderQuantityValid} className={`${adminInput} mt-2`} />
                {!minOrderQuantityValid && <span role="alert" className="mt-1 block text-[11.5px] font-semibold text-red-700 dark:text-red-300">Ingresa un número entero entre 1 y 10000.</span>}
              </label>
              <label className="block text-[12.5px] font-bold">
                Disponibilidad
                <Hint>«Bajo pedido» (lo normal): no lo tienes guardado; cuando el cliente pide, se lo compras al proveedor. Siempre se puede vender. «Disponible»: ya lo compraste y lo tienes; se controla en Inventario y se agota cuando el stock llega a 0.</Hint>
                <select value={availability} onChange={(e) => setAvailability(e.target.value as Product["availability"])} className={`${adminInput} mt-2`}>
                  <option value="bajo-pedido">Bajo pedido</option>
                  <option value="disponible">Disponible (tengo stock)</option>
                </select>
              </label>
              {availability === "disponible" && !product && (
                <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
                  Un {noun} nuevo empieza con 0 unidades, así que en la tienda aparecerá como «{outOfStockLabel(type)}». Después de guardarlo, registra una entrada en Inventario con las unidades que tienes.
                </p>
              )}
            </div>
          )}

          {/* Página 2: Imágenes */}
          {page === 2 && (
            <div className="space-y-4">
              <label className="block text-[12.5px] font-bold">
                Tipo
                <Hint>Clasificación general: los animales vivos se muestran como «ejemplares» y el resto como «productos». Ayuda a los clientes a filtrar en la tienda.</Hint>
                <select value={type} onChange={(e) => setType(e.target.value as SellableProductType)} className={`${adminInput} mt-2`}>
                  {SELLABLE_PRODUCT_TYPES.map((value) => [value, PRODUCT_TYPE_LABELS[value]] as const).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="rounded-xl border border-dashed border-[#c9cfcb] p-4 dark:border-border">
                <p className="text-[12.5px] font-bold">Imágenes *</p>
                <p className="mb-3 mt-1 text-[11.5px] leading-snug text-[#66736a] dark:text-muted-foreground">Fotos que verá el cliente, hasta 8. La primera es la portada que aparece en el catálogo; puedes cambiarla con «Usar de portada».</p>
                <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" multiple className="sr-only" disabled={isUploading || busy} onChange={(e) => void uploadImage(e)} />
                <button type="button" disabled={isUploading || busy || imageGallery.length >= 8} onClick={() => imageInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-[12px] font-bold text-white hover:bg-primary-hover disabled:opacity-60">
                  <Upload size={14} /> {isUploading ? "Subiendo…" : "Subir imágenes"}
                </button>
                {uploadError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{uploadError}</p>}

                {imageGallery.length > 0 && (
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {imageGallery.map((src, idx) => (
                      <li key={`${src}-${idx}`} className="overflow-hidden rounded-xl border border-[#e8ece6] dark:border-border">
                        <div className="relative aspect-square bg-[#eef0ec] dark:bg-muted">
                          <Image src={src} alt={`Imagen ${idx + 1}`} fill sizes="180px" unoptimized={src.startsWith("https://")} className="object-cover" />
                          {idx === 0 && <span className="absolute top-2 left-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">Portada</span>}
                        </div>
                        <div className="flex items-center justify-between gap-1 p-2">
                          {idx > 0 ? (
                            <button type="button" onClick={() => setImageGallery((c) => [c[idx], ...c.filter((_, i) => i !== idx)])} className="text-[10px] font-bold text-primary hover:underline">
                              Usar de portada
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#66736a]">Principal</span>
                          )}
                          <button type="button" onClick={() => setImageGallery((c) => c.filter((_, i) => i !== idx))} className="rounded-md p-1.5 text-red-600 hover:bg-red-50">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Página 3: Publicación */}
          {page === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#e8ece6] bg-[#f8faf6] p-4 dark:border-border dark:bg-[#17211a]">
                <dl className="space-y-2 text-[12.5px]">
                  <div>
                    <dt className="text-[#66736a] dark:text-muted-foreground">Nombre</dt>
                    <dd className="mt-0.5 font-bold">{name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[#66736a] dark:text-muted-foreground">Categoría</dt>
                    <dd className="mt-0.5 font-bold">{categories.find((c) => c.id === categoryId)?.name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[#66736a] dark:text-muted-foreground">Precio de venta al público</dt>
                    <dd className="mt-0.5 font-bold">{formatPEN(price)}</dd>
                  </div>
                  {costPrice !== null && (
                    <>
                      <div>
                        <dt className="text-[#66736a] dark:text-muted-foreground">Precio de compra al proveedor</dt>
                        <dd className="mt-0.5 font-bold">{formatPEN(costPrice)}</dd>
                      </div>
                      <div>
                        <dt className="text-[#66736a] dark:text-muted-foreground">Tu ganancia por unidad</dt>
                        <dd className="mt-0.5 font-bold text-primary dark:text-[#78c895]">{formatPEN(price - costPrice)}</dd>
                      </div>
                    </>
                  )}
                </dl>
              </div>

              <label className="block text-[12.5px] font-bold">
                Orden del catálogo
                <Hint>Posición del {noun} en la tienda: los números más bajos aparecen primero. Usa 0 si no te importa el orden.</Hint>
                <input type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className={`${adminInput} mt-2`} />
              </label>

              <label className="flex items-start gap-2 rounded-xl border border-[#e8ece6] bg-[#f8faf6] p-3 text-[12.5px] font-bold dark:border-border dark:bg-[#17211a]">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#164b2d]" />
                <span>
                  Publicado en el catálogo
                  <Hint>Si está marcado, los clientes pueden ver y comprar el {noun}. Desmárcalo para guardarlo como borrador sin publicarlo.</Hint>
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 border-t border-[#eef0ec] dark:border-border bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-sm px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GhostButton onClick={onClose} disabled={busy || isUploading} className="px-4 py-2">
              Cancelar
            </GhostButton>
          </div>
          <div className="flex gap-2">
            {page > 0 && (
              <GhostButton type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={busy || isUploading} className="px-3 py-2">
                <ArrowLeft size={16} />
              </GhostButton>
            )}
            {page < pages.length - 1 ? (
              <PrimaryButton type="button" onClick={() => setPage((p) => Math.min(pages.length - 1, p + 1))} disabled={!canContinue || busy || isUploading} className="px-4 py-2">
                Siguiente <ArrowRight size={16} />
              </PrimaryButton>
            ) : (
              <PrimaryButton
                type="button"
                disabled={!canContinue || busy || isUploading}
                onClick={() => {
                  onSave({
                    id: ensureProductId(),
                    name: name.trim(),
                    description: description.trim(),
                    highlights: highlightsText.split("\n").map((v: string) => v.trim()).filter(Boolean),
                    specifications: specificationsText.split("\n").map((line: string) => {
                      const sep = line.indexOf("|");
                      return sep < 0 ? null : { label: line.slice(0, sep).trim(), value: line.slice(sep + 1).trim() };
                    }).filter((r): r is { label: string; value: string } => Boolean(r?.label && r.value)),
                    categoryId,
                    supplierId: supplierId || null,
                    price,
                    costPrice,
                    unit: unit.trim() || null,
                    minOrderQuantity,
                    availability,
                    type,
                    imageSrc: imageGallery[0],
                    imageGallery,
                    sortOrder,
                    isActive,
                  });
                }}
                className="px-4 py-2"
              >
                {busy ? "Guardando…" : `Guardar ${noun}`}
              </PrimaryButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
