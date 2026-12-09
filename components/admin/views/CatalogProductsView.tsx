"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminCard, PrimaryButton } from "@/components/admin";
import { ErrorAlert } from "@/components/admin/views/catalog/ErrorAlert";
import { ProductTable } from "@/components/admin/views/catalog/ProductTable";
import { errorMessage, jsonInit, noStore, requestJson } from "@/lib/admin/client-request";
import { PRODUCTS_ENDPOINT, loadWithReferences, patchProduct } from "@/components/admin/views/catalog/productApi";
import type { Category, Product, ProductInput, Supplier } from "@/components/admin/views/catalog/types";
import { ProductFormPages } from "./ProductFormPages";

export function CatalogProductsView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  // "new" abre el formulario vacío; un Product abre la edición.
  const [modal, setModal] = useState<Product | "new" | null>(null);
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

  async function mutate(request: () => Promise<unknown>, fallback: string, onSuccess: () => void) {
    setBusy(true);
    setError("");
    try {
      await request();
      onSuccess();
      await load();
    } catch (cause) {
      toast.error(errorMessage(cause, fallback));
    } finally {
      setBusy(false);
    }
  }

  const save = (input: ProductInput) => {
    const creating = modal === "new";
    const fallback = creating ? "No se pudo crear el artículo" : "No se pudo guardar el artículo";
    return mutate(
      () => creating
        ? requestJson<unknown>(PRODUCTS_ENDPOINT, jsonInit("POST", input), fallback)
        : patchProduct(input, fallback),
      fallback,
      () => {
        toast.success(creating ? "Artículo creado" : "Cambios guardados", { description: input.name });
        setModal(null);
      },
    );
  };

  const remove = (product: Product) => {
    if (!confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)) return;
    const fallback = "No se pudo eliminar el artículo";
    void mutate(
      () => requestJson<unknown>(PRODUCTS_ENDPOINT, jsonInit("DELETE", { id: product.id }), fallback),
      fallback,
      () => toast.success("Artículo eliminado", { description: product.name }),
    );
  };

  const toggle = (product: Product) =>
    mutate(() => patchProduct({ id: product.id, isActive: !product.isActive }, "No se pudo actualizar el artículo"), "No se pudo actualizar el artículo", () =>
      toast.success(product.isActive ? "Artículo despublicado" : "Artículo publicado", {
        description: product.name,
      }),
    );

  return (
    <div className="space-y-4">
      {error ? <ErrorAlert>{error}</ErrorAlert> : null}
      <AdminCard
        title={`Catálogo (${products.length})`}
        action={
          <PrimaryButton disabled={busy || loading || categories.length === 0} onClick={() => setModal("new")} className="px-4 py-2 text-[12px]">
            + Nuevo artículo
          </PrimaryButton>
        }
      >
        {!loading && categories.length === 0 ? (
          <p className="mb-3 text-[12px] text-muted-foreground">Primero crea una categoría en Categorías para poder registrar artículos.</p>
        ) : null}
        <div className="overflow-x-auto">
          <ProductTable
            products={products}
            busy={busy}
            onEdit={(product) => {
              setError("");
              setModal(product);
            }}
            onToggle={(product) => void toggle(product)}
            onDelete={remove}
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
          key={modal === "new" ? "new" : modal.id}
          product={modal === "new" ? undefined : modal}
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
