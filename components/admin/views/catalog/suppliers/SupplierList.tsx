import { AdminCard } from "@/components/admin";
import { cn } from "@/lib/utils";
import type { SupplierData } from "./types";

type SupplierListProps = {
  suppliers: SupplierData[];
  loading: boolean;
  selectedId?: string;
  onSelect: (supplier: SupplierData) => void;
};

export function SupplierList({ suppliers, loading, selectedId, onSelect }: SupplierListProps) {
  return (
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
              onClick={() => onSelect(supplier)}
              className={cn(
                "w-full rounded-lg border p-3 text-left transition-colors",
                selectedId === supplier.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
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
  );
}
