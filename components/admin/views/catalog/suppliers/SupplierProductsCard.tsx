import { AdminCard, PrimaryButton } from "@/components/admin";
import type { Product } from "../types";

type SupplierProductsCardProps = {
  supplierName: string;
  products: Product[];
  loading: boolean;
  canCreate: boolean;
  onCreate: () => void;
};

export function SupplierProductsCard({ supplierName, products, loading, canCreate, onCreate }: SupplierProductsCardProps) {
  return (
    <AdminCard title={`Artículos de ${supplierName}`}>
      {loading ? (
        <p className="text-[12.5px] text-muted-foreground">Cargando artículos…</p>
      ) : (
        <>
          <div className="mb-4 flex gap-2">
            <PrimaryButton onClick={onCreate} disabled={!canCreate} className="px-4 py-2 text-[12px]">
              + Crear artículo
            </PrimaryButton>
          </div>
          {!canCreate && (
            <p className="mb-4 text-[12px] text-muted-foreground">
              Primero crea una categoría en Catálogo para poder registrar artículos.
            </p>
          )}

          {products.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">No hay artículos de este proveedor.</p>
          ) : (
            <ul className="space-y-2">
              {products.map((product) => (
                <li key={product.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[13px]">{product.name}</p>
                      <p className="text-[11.5px] text-muted-foreground">
                        S/ {(product.priceCents / 100).toFixed(2)} {product.unit ? `/ ${product.unit}` : ""}
                      </p>
                      {product.costPriceCents && (
                        <p className="text-[11.5px] text-muted-foreground">
                          Costo: S/ {(product.costPriceCents / 100).toFixed(2)} · Margen comercial: S/ {((product.priceCents - product.costPriceCents) / 100).toFixed(2)}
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
  );
}
