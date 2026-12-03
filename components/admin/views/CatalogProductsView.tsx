"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin";
import { ErrorAlert } from "@/components/admin/views/catalog/ErrorAlert";
import { ProductTable } from "@/components/admin/views/catalog/ProductTable";
import { errorMessage, noStore, requestJson } from "@/lib/admin/client-request";
import { PRODUCTS_ENDPOINT, loadWithReferences, patchProduct } from "@/components/admin/views/catalog/productApi";
import type { Category, Product, ProductInput, Supplier } from "@/components/admin/views/catalog/types";
import { ProductFormPages } from "./ProductFormPages";

export function CatalogProductsView() {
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
      const data = await loadWithReferences(
        requestJson<Product[]>(PRODUCTS_ENDPOINT, noStore, "No se pudieron cargar los artículos"),
      );
      setProducts(data.main);
      setCategories(data.categories);
      setSuppliers(data.suppliers);
      setError("");
    } catch (cause) {
      setError(errorMessage(cause, "No se pudieron cargar los datos"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function mutate(body: unknown, fallback: string, onSuccess: () => void) {
    setBusy(true);
    setError("");
    try {
      await patchProduct(body, fallback);
      onSuccess();
      await load();
    } catch (cause) {
      toast.error(errorMessage(cause, fallback));
    } finally {
      setBusy(false);
    }
  }

  const save = (input: ProductInput) =>
    mutate(input, "No se pudo guardar el artículo", () => {
      toast.success("Cambios guardados", { description: input.name });
      setModal(null);
    });

  const toggle = (product: Product) =>
    mutate({ id: product.id, isActive: !product.isActive }, "No se pudo actualizar el artículo", () =>
      toast.success(product.isActive ? "Artículo despublicado" : "Artículo publicado", {
        description: product.name,
      }),
    );

  return (
    <div className="space-y-4">
      {error ? <ErrorAlert>{error}</ErrorAlert> : null}
      <AdminCard title={`Catálogo (${products.length})`}>
        <div className="overflow-x-auto">
          <ProductTable
            products={products}
            busy={busy}
            onEdit={(product) => {
              setError("");
              setModal(product);
            }}
            onToggle={(product) => void toggle(product)}
          />
          {loading ? (
            <p className="py-8 text-center text-sm text-[#66736a]">Cargando catálogo…</p>
          ) : products.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#66736a]">Aún no hay artículos registrados.</p>
          ) : null}
        </div>
      </AdminCard>
      {modal ? (
        <ProductFormPages
          key={modal.id}
          product={modal}
          categories={categories}
          suppliers={suppliers}
          busy={busy}
          onClose={() => setModal(null)}
          onSave={save}
        />
      ) : null}
    </div>
  );
}
