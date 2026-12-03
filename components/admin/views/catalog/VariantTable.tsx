import { GhostButton } from "@/components/admin";
import { formatPENCents } from "@/lib/currency";
import type { ProductVariantRow } from "./variants";

type VariantTableProps = {
  variants: ProductVariantRow[];
  loading: boolean;
  busy: boolean;
  onSetActive: (variant: ProductVariantRow, isActive: boolean) => void;
};

function MessageRow({ children }: { children: string }) {
  return <tr><td colSpan={6} className="px-3 py-6 text-center text-[#66736a]">{children}</td></tr>;
}

export function VariantTable({ variants, loading, busy, onSetActive }: VariantTableProps) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[12.5px]">
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            {["Variante", "Código", "Precio", "Stock", "Estado", ""].map((label) => (
              <th key={label || "acciones"} scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
          {variants.map((variant) => (
            <tr key={variant.id} className={variant.isActive ? "" : "opacity-60"}>
              <td className="px-3 py-2.5 font-bold">{variant.name}</td>
              <td className="px-3 py-2.5">{variant.sku}</td>
              <td className="px-3 py-2.5">{variant.priceCents === null ? "—" : formatPENCents(variant.priceCents)}</td>
              <td className="px-3 py-2.5 font-bold">{variant.stock}</td>
              <td className="px-3 py-2.5">{variant.isActive ? "Activa" : "Inactiva"}</td>
              <td className="px-3 py-2.5 text-right">
                <GhostButton className="px-3 py-1.5 text-[12px]" disabled={busy} onClick={() => onSetActive(variant, !variant.isActive)}>
                  {variant.isActive ? "Desactivar" : "Activar"}
                </GhostButton>
              </td>
            </tr>
          ))}
          {loading ? <MessageRow>Cargando variantes…</MessageRow> : null}
          {!loading && variants.length === 0 ? <MessageRow>Este artículo todavía no tiene variantes. La tienda usa su stock general.</MessageRow> : null}
        </tbody>
      </table>
    </div>
  );
}
