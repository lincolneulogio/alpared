"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminCard, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";
import { type Category, type Product, type ProductInput, type Supplier } from "./CatalogProductsView";
import { ProductFormPages } from "./ProductFormPages";

type SupplierData = {
  id: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  notes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type SupplierForm = Omit<SupplierData, "id" | "createdAt" | "updatedAt">;

const emptySupplierForm: SupplierForm = {
  name: "",
  phone: "",
  email: "",
  location: "",
  notes: "",
  isActive: true,
};

export function ProveedoresView() {
  const [suppliers, setSuppliers] = useState<SupplierData[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierData | null>(null);
  const [products, setProducts] = useState<(Product & { supplierName?: string })[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [supplierList, setSupplierList] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);

  const [supplierForm, setSupplierForm] = useState<SupplierForm>(emptySupplierForm);
  const [editingSupplier, setEditingSupplier] = useState<string | null>(null);
  const [savingSupplier, setSavingSupplier] = useState(false);

  const [showProductModal, setShowProductModal] = useState(false);

  useEffect(() => {
    void loadSuppliers();
    void loadProducts();
  }, []);

  async function loadSuppliers() {
    try {
      const rows = await api.get("admin/suppliers", { cache: "no-store" }).json<SupplierData[]>();
      setSuppliers(rows);
      setSupplierList(rows);
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudieron cargar los proveedores."));
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    setProductsLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch("/api/admin/catalog/products", { cache: "no-store" }),
        fetch("/api/admin/catalog/categories", { cache: "no-store" }),
      ]);
      const [productData, categoryData] = await Promise.all([
        productResponse.json(),
        categoryResponse.json(),
      ]);
      if (!productResponse.ok) {
        toast.error(productData.error ?? "No se pudieron cargar los artículos.");
        return;
      }
      if (!categoryResponse.ok) {
        toast.error(categoryData.error ?? "No se pudieron cargar las categorías.");
        return;
      }
      setProducts(Array.isArray(productData) ? productData : []);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    } catch {
      toast.error("Error al cargar datos.");
    } finally {
      setProductsLoading(false);
    }
  }

  useEffect(() => {
    if (selectedSupplier && categories.length === 0) {
      void loadProducts();
    }
  }, [selectedSupplier, categories.length]);

  async function saveSupplier(e: React.FormEvent) {
    e.preventDefault();
    setSavingSupplier(true);
    try {
      const saved = editingSupplier
        ? await api.put("admin/suppliers", { json: { id: editingSupplier, ...supplierForm } }).json<SupplierData>()
        : await api.post("admin/suppliers", { json: supplierForm }).json<SupplierData>();

      setSuppliers((rows) => {
        const idx = rows.findIndex((r) => r.id === saved.id);
        return idx >= 0 ? [...rows.slice(0, idx), saved, ...rows.slice(idx + 1)] : [...rows, saved];
      });
      setSupplierList((rows) => {
        const idx = rows.findIndex((r) => r.id === saved.id);
        return idx >= 0 ? [...rows.slice(0, idx), saved, ...rows.slice(idx + 1)] : [...rows, saved];
      });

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
    if (!confirm(`¿Eliminar el proveedor "${name}" y todos sus artículos?`)) return;

    try {
      await api.delete("admin/suppliers", { json: { id } });
      setSuppliers((rows) => rows.filter((r) => r.id !== id));
      setSupplierList((rows) => rows.filter((r) => r.id !== id));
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

    try {
      const response = await fetch("/api/admin/catalog/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...input, supplierId: selectedSupplier.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el artículo");
      toast.success("Artículo creado", { description: input.name });
      setShowProductModal(false);
      await loadProducts();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo guardar el artículo");
    }
  }

  const supplierProducts = products.filter((p) => p.supplierId === selectedSupplier?.id);

  return (
    <div className="space-y-5">
      {/* Proveedores */}
      <AdminCard title="Registrar proveedor">
        <p className="mb-4 text-[12.5px] text-muted-foreground">Registro interno. Los proveedores no necesitan una cuenta en la tienda.</p>
        <form onSubmit={saveSupplier} className="grid gap-3 sm:grid-cols-2">
          <label className="text-[12.5px] font-bold">
            Nombre o razón social
            <input
              className={adminInput}
              value={supplierForm.name}
              minLength={2}
              maxLength={160}
              required
              onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
            />
          </label>
          <label className="text-[12.5px] font-bold">
            Teléfono
            <input
              className={adminInput}
              value={supplierForm.phone}
              maxLength={40}
              onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
            />
          </label>
          <label className="text-[12.5px] font-bold">
            Correo
            <input
              className={adminInput}
              type="email"
              value={supplierForm.email}
              maxLength={254}
              onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
            />
          </label>
          <label className="text-[12.5px] font-bold">
            Ubicación
            <input
              className={adminInput}
              value={supplierForm.location}
              maxLength={300}
              onChange={(e) => setSupplierForm({ ...supplierForm, location: e.target.value })}
            />
          </label>
          <label className="text-[12.5px] font-bold sm:col-span-2">
            Notas internas
            <textarea className={`${adminInput} mt-1.5`} value={supplierForm.notes} maxLength={2000} onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" checked={supplierForm.isActive} onChange={(e) => setSupplierForm({ ...supplierForm, isActive: e.target.checked })} />
            <span className="font-bold">Activo</span>
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <PrimaryButton disabled={savingSupplier} className="px-4 py-2 text-[12px]">
              {savingSupplier ? "Guardando…" : "Guardar"}
            </PrimaryButton>
            {editingSupplier ? (
              <GhostButton
                type="button"
                onClick={() => {
                  setEditingSupplier(null);
                  setSupplierForm(emptySupplierForm);
                }}
                className="px-3 py-2 text-[12px]"
              >
                Cancelar
              </GhostButton>
            ) : null}
          </div>
        </form>
      </AdminCard>

      {/* Lista de proveedores */}
      <AdminCard title="Proveedores">
        {loading ? (
          <p className="text-[12.5px] text-muted-foreground">Cargando…</p>
        ) : suppliers.length === 0 ? (
          <p className="text-[12.5px] text-muted-foreground">No hay proveedores registrados.</p>
        ) : (
          <div className="space-y-2">
            {suppliers.map((supplier) => (
              <button
                key={supplier.id}
                type="button"
                onClick={() => {
                  setSelectedSupplier(supplier);
                  void loadProducts();
                }}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transition-colors",
                  selectedSupplier?.id === supplier.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50",
                )}
              >
                <p className="font-bold text-[13px]">{supplier.name}</p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {[supplier.phone, supplier.email, supplier.location].filter(Boolean).join(" · ") || "Sin datos"}
                </p>
              </button>
            ))}
          </div>
        )}
      </AdminCard>

      {/* Artículos del proveedor seleccionado */}
      {selectedSupplier && (
        <AdminCard title={`Artículos de ${selectedSupplier.name}`}>
          {productsLoading ? (
            <p className="text-[12.5px] text-muted-foreground">Cargando artículos…</p>
          ) : (
            <>
              <div className="mb-4 flex gap-2">
                <PrimaryButton
                  onClick={() => setShowProductModal(true)}
                  disabled={productsLoading || categories.length === 0}
                  className="px-4 py-2 text-[12px]"
                >
                  {productsLoading ? "Cargando..." : "+ Crear artículo"}
                </PrimaryButton>
              </div>

              {supplierProducts.length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">No hay artículos de este proveedor.</p>
              ) : (
                <ul className="space-y-2">
                  {supplierProducts.map((product) => (
                    <li key={product.id} className="rounded-lg border border-border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-[13px]">{product.name}</p>
                          <p className="text-[11.5px] text-muted-foreground">
                            S/ {(product.priceCents / 100).toFixed(2)} {product.unit ? `/ ${product.unit}` : ""}
                          </p>
                          {product.costPriceCents && (
                            <p className="text-[11.5px] text-muted-foreground">
                              Costo: S/ {(product.costPriceCents / 100).toFixed(2)} · Margen: S/ {((product.priceCents - product.costPriceCents) / 100).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </AdminCard>
      )}

      {/* ProductFormPages */}
      {showProductModal && (
        <ProductFormPages
          product={undefined}
          categories={categories}
          suppliers={supplierList}
          busy={false}
          onClose={() => setShowProductModal(false)}
          onSave={saveProduct}
        />
      )}

      {/* Botones para editar/eliminar proveedor seleccionado */}
      {selectedSupplier && (
        <div className="flex gap-2">
          <PrimaryButton
            onClick={() => {
              setEditingSupplier(selectedSupplier.id);
              setSupplierForm({
                name: selectedSupplier.name,
                phone: selectedSupplier.phone,
                email: selectedSupplier.email,
                location: selectedSupplier.location,
                notes: selectedSupplier.notes,
                isActive: selectedSupplier.isActive,
              });
            }}
            className="px-4 py-2 text-[12px]"
          >
            Editar proveedor
          </PrimaryButton>
          <GhostButton
            onClick={() => void deleteSupplier(selectedSupplier.id, selectedSupplier.name)}
            className="px-4 py-2 text-[12px]"
          >
            Eliminar proveedor
          </GhostButton>
        </div>
      )}
    </div>
  );
}
