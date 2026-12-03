"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { AdminCard } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { PRODUCT_TYPE_LABELS, type ProductTypeValue } from "@/lib/catalog/product-types";
import { toast } from "sonner";
import { ProductFormPages } from "./ProductFormPages";

export type Product = {
  id: string;
  name: string;
  description: string;
  highlights: string[];
  specifications: { label: string; value: string }[];
  categoryId: string;
  categoryName: string;
  supplierId: string | null;
  supplierName?: string | null;
  priceCents: number;
  costPriceCents?: number | null;
  unit: string | null;
  minOrderQuantity: number;
  availability: "disponible" | "bajo-pedido";
  type: ProductTypeValue;
  imageSrc: string;
  imageGallery: string[];
  stock: number;
  sortOrder: number;
  isActive: boolean;
};
export type Category = { id: string; name: string; isActive: boolean };
export type Supplier = { id: string; name: string; isActive: boolean };
export type ProductInput = Omit<Product, "id" | "categoryName" | "priceCents" | "stock" | "costPriceCents" | "supplierName"> & { id?: string; price: number; costPrice?: number | null };

const typeLabels = PRODUCT_TYPE_LABELS;

export function CatalogProductsView({ base = "/panel" }: { base?: "/panel" | "/staff" | "/superadmin" }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [modal, setModal] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [productResponse, categoryResponse, supplierResponse] = await Promise.all([
        fetch("/api/admin/catalog/products", { cache: "no-store" }),
        fetch("/api/admin/catalog/categories", { cache: "no-store" }),
        fetch("/api/admin/suppliers", { cache: "no-store" }),
      ]);
      const [productData, categoryData, supplierData] = await Promise.all([
        productResponse.json(),
        categoryResponse.json(),
        supplierResponse.json(),
      ]);
      if (!productResponse.ok) throw new Error(productData.error ?? "No se pudieron cargar los artículos");
      if (!categoryResponse.ok) throw new Error(categoryData.error ?? "No se pudieron cargar las categorías");
      if (!supplierResponse.ok) throw new Error(supplierData.error ?? "No se pudieron cargar los proveedores");
      setProducts(productData);
      setCategories(categoryData);
      setSuppliers(supplierData);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar los datos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(input: ProductInput) {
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
      setModal(null);
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo guardar el artículo");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(product: Product) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/catalog/products", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: product.id, isActive: !product.isActive }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar el artículo");
      toast.success(product.isActive ? "Artículo despublicado" : "Artículo publicado", { description: product.name });
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar el artículo");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <AdminCard title={`Catálogo (${products.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[12.5px]">
            <thead><tr className="text-[#66736a] dark:text-[#a4b0a7]">{["Artículo", "Categoría", "Precio", "Tipo", "Estado", "Acciones"].map((label) => <th key={label} scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-[#1d2921]">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#eef0ec] dark:divide-[#304036]">
              {products.map((product) => <tr key={product.id} className={!product.isActive ? "opacity-60" : ""}>
                <td className="px-3 py-3"><Link href={`${base}/catalogo/${encodeURIComponent(product.id)}`} className="block font-bold text-primary hover:underline">{product.name}</Link><span className="text-[11px] text-[#929b94]">{product.id}</span></td>
                <td className="px-3 py-3">{product.categoryName}</td>
                <td className="px-3 py-3">{formatPEN(product.priceCents / 100)}{product.unit ? ` ${product.unit}` : ""}</td>
                <td className="px-3 py-3">{typeLabels[product.type]}</td>
                <td className="px-3 py-3"><span className={product.isActive ? "font-semibold text-green-700" : "font-semibold text-[#66736a]"}>{product.isActive ? "Activo" : "Inactivo"}</span></td>
                <td className="px-3 py-3"><div className="flex justify-end gap-2">
                  <Link href={`${base}/catalogo/${encodeURIComponent(product.id)}`} className="rounded-md p-2 text-[#66736a] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-[#a4b0a7] dark:hover:bg-[#29382e] dark:hover:text-[#e8efe9]" aria-label={`Ver ${product.name}`} title="Ver ficha"><Eye size={15} /></Link>
                  <button type="button" disabled={busy} onClick={() => { setError(""); setModal(product); }} className="rounded-md p-2 text-[#66736a] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-[#a4b0a7] dark:hover:bg-[#29382e] dark:hover:text-[#e8efe9]" aria-label={`Editar ${product.name}`} title="Editar"><Pencil size={15} /></button>
                  <button type="button" disabled={busy} onClick={() => void toggle(product)} className={`min-w-24 rounded-lg border px-3 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${product.isActive ? "border-[#dce3da] text-[#475467] hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-[#45564a] dark:text-[#e8efe9] dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300" : "border-[#dce3da] text-[#475467] hover:border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-[#45564a] dark:text-[#e8efe9] dark:hover:border-green-800 dark:hover:bg-green-950/40 dark:hover:text-green-300"}`}>{product.isActive ? "Desactivar" : "Activar"}</button>
                </div></td>
              </tr>)}
            </tbody>
          </table>
          {loading ? <p className="py-8 text-center text-sm text-[#66736a]">Cargando catálogo…</p> : products.length === 0 ? <p className="py-8 text-center text-sm text-[#66736a]">Aún no hay artículos registrados.</p> : null}
        </div>
      </AdminCard>
      {modal ? <ProductFormPages key={modal.id} product={modal} categories={categories} suppliers={suppliers} busy={busy} onClose={() => setModal(null)} onSave={save} /> : null}
    </div>
  );
}
