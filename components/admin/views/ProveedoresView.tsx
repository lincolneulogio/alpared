"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GhostButton, PrimaryButton, useAdminPermission } from "@/components/admin";
import { SupplierFormCard } from "@/components/admin/views/catalog/suppliers/SupplierFormCard";
import { SupplierList } from "@/components/admin/views/catalog/suppliers/SupplierList";
import { SupplierProductsCard } from "@/components/admin/views/catalog/suppliers/SupplierProductsCard";
import { SupplierStatementCard } from "@/components/admin/views/catalog/suppliers/SupplierStatementCard";
import {
  emptySupplierForm,
  formFromSupplier,
  upsertSupplier,
  type SupplierData,
  type SupplierForm,
} from "@/components/admin/views/catalog/suppliers/types";
import { useSupplierCatalog } from "@/components/admin/views/catalog/suppliers/useSupplierCatalog";
import { errorMessage, jsonInit, requestJson } from "@/lib/admin/client-request";
import { PRODUCTS_ENDPOINT } from "@/components/admin/views/catalog/productApi";
import type { ProductInput } from "@/components/admin/views/catalog/types";
import { api, readApiError } from "@/lib/http";
import { ProductFormPages } from "./ProductFormPages";

export function ProveedoresView() {
  const [suppliers, setSuppliers] = useState<SupplierData[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierData | null>(null);
  const [loading, setLoading] = useState(true);
  const [supplierForm, setSupplierForm] = useState<SupplierForm>(emptySupplierForm);
  const [editingSupplier, setEditingSupplier] = useState<string | null>(null);
  const [savingSupplier, setSavingSupplier] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  // Los artículos viven en el catálogo: sin ese módulo solo se gestionan los proveedores.
  const canProducts = useAdminPermission(["catalog.products.view", "catalog.products.create", "catalog.products.update"]);
  const canSupplierView = useAdminPermission("suppliers.view");
  const canSupplierCreate = useAdminPermission("suppliers.create");
  const canSupplierUpdate = useAdminPermission("suppliers.update");
  const canSupplierDelete = useAdminPermission("suppliers.delete");
  const canStatement = canSupplierView;
  const catalog = useSupplierCatalog(canProducts);
  const { products, setProducts, categories, load: loadProducts } = catalog;

  async function loadSuppliers() {
    try {
      setSuppliers(await api.get("admin/suppliers", { cache: "no-store" }).json<SupplierData[]>());
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudieron cargar los proveedores."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSuppliers();
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (selectedSupplier && categories.length === 0) {
      void loadProducts();
    }
  }, [selectedSupplier, categories.length, loadProducts]);

  async function saveSupplier(e: React.FormEvent) {
    e.preventDefault();
    setSavingSupplier(true);
    try {
      const saved = editingSupplier
        ? await api.put("admin/suppliers", { json: { id: editingSupplier, ...supplierForm } }).json<SupplierData>()
        : await api.post("admin/suppliers", { json: supplierForm }).json<SupplierData>();

      setSuppliers((rows) => upsertSupplier(rows, saved));
      if (editingSupplier === selectedSupplier?.id) {
        setSelectedSupplier(saved);
      }
      setSupplierForm(emptySupplierForm);
      setEditingSupplier(null);
      toast.success(editingSupplier ? "Proveedor actualizado" : "Proveedor creado");
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo guardar el proveedor."));
    } finally {
      setSavingSupplier(false);
    }
  }

  async function deleteSupplier(id: string, name: string) {
    if (!confirm(`¿Eliminar el proveedor "${name}"? Solo es posible si no tiene artículos ni pedidos.`)) return;

    try {
      await api.delete("admin/suppliers", { json: { id } });
      setSuppliers((rows) => rows.filter((r) => r.id !== id));
      if (selectedSupplier?.id === id) {
        setSelectedSupplier(null);
        setProducts([]);
      }
      toast.success("Proveedor eliminado");
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo eliminar el proveedor."));
    }
  }

  async function saveProduct(input: ProductInput) {
    if (!selectedSupplier) return;
    const fallback = "No se pudo guardar el artículo";
    try {
      await requestJson<unknown>(PRODUCTS_ENDPOINT, jsonInit("POST", { ...input, supplierId: input.supplierId ?? selectedSupplier.id }), fallback);
      toast.success("Artículo creado", { description: input.name });
      setShowProductModal(false);
      await loadProducts();
    } catch (cause) {
      toast.error(errorMessage(cause, fallback));
    }
  }

  return (
    <div className="space-y-5">
      {(editingSupplier ? canSupplierUpdate : canSupplierCreate) ? <SupplierFormCard
        form={supplierForm}
        editing={editingSupplier !== null}
        saving={savingSupplier}
        onChange={setSupplierForm}
        onSubmit={saveSupplier}
        onCancel={() => {
          setEditingSupplier(null);
          setSupplierForm(emptySupplierForm);
        }}
      /> : null}

      <SupplierList
        suppliers={suppliers}
        loading={loading}
        selectedId={selectedSupplier?.id}
        onSelect={(supplier) => {
          setSelectedSupplier(supplier);
          void loadProducts();
        }}
      />

      {selectedSupplier && canStatement ? <SupplierStatementCard supplierId={selectedSupplier.id} /> : null}

      {selectedSupplier && canProducts && (
        <SupplierProductsCard
          supplierName={selectedSupplier.name}
          products={products.filter((p) => p.supplierId === selectedSupplier.id)}
          loading={catalog.loading}
          canCreate={categories.length > 0}
          onCreate={() => setShowProductModal(true)}
        />
      )}

      {showProductModal && (
        <ProductFormPages
          product={undefined}
          categories={categories}
          suppliers={suppliers}
          defaultSupplierId={selectedSupplier?.id}
          busy={false}
          onClose={() => setShowProductModal(false)}
          onSave={saveProduct}
        />
      )}

      {selectedSupplier && (canSupplierUpdate || canSupplierDelete) && (
        <div className="flex gap-2">
          {canSupplierUpdate ? <PrimaryButton
            onClick={() => {
              setEditingSupplier(selectedSupplier.id);
              setSupplierForm(formFromSupplier(selectedSupplier));
            }}
            className="px-4 py-2 text-[12px]"
          >
            Editar proveedor
          </PrimaryButton> : null}
          {canSupplierDelete ? <GhostButton onClick={() => void deleteSupplier(selectedSupplier.id, selectedSupplier.name)} className="px-4 py-2 text-[12px]">
            Eliminar proveedor
          </GhostButton> : null}
        </div>
      )}
    </div>
  );
}
