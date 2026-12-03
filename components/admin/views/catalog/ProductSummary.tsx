import { CheckCircle2, CircleOff } from "lucide-react";
import { formatPEN } from "@/lib/currency";
import { PRODUCT_TYPE_LABELS } from "@/lib/catalog/product-types";
import type { Product } from "./types";

const statCard = "rounded-xl bg-[#f8faf6] p-3 dark:bg-[#17211a]";
const statLabel = "text-[11px] font-semibold uppercase tracking-wide text-[#929b94]";

export function ProductSummary({ product, variantStock }: { product: Product; variantStock: number | null }) {
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${product.isActive ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-gray-100 text-gray-700 dark:bg-muted dark:text-muted-foreground"}`}>
          {product.isActive ? <CheckCircle2 size={13} /> : <CircleOff size={13} />}
          {product.isActive ? "Activo" : "Inactivo"}
        </span>
        <span className="rounded-full bg-[#f3f5f1] px-2.5 py-1 text-xs font-semibold text-[#66736a] dark:bg-muted dark:text-muted-foreground">{PRODUCT_TYPE_LABELS[product.type]}</span>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#929b94]">Código: {product.id}</p>
      <h2 className="mt-1 font-heading text-2xl font-bold text-[#17251c] dark:text-white">{product.name}</h2>
      <p className="mt-2 text-sm text-[#66736a] dark:text-muted-foreground">Categoría: <span className="font-semibold text-[#17251c] dark:text-foreground">{product.categoryName}</span></p>
      <p className="mt-5 font-heading text-3xl font-extrabold text-primary">{formatPEN(product.priceCents / 100)}{product.unit ? <span className="ml-1 text-base font-semibold">/ {product.unit}</span> : null}</p>
      <p className="mt-2 text-xs font-semibold text-[#66736a] dark:text-muted-foreground">{product.availability === "disponible" ? "Disponible" : "Bajo pedido"}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className={statCard}>
          <p className={statLabel}>Stock</p>
          <p className="mt-1 text-lg font-bold">{variantStock ?? product.stock}</p>
          <p className="text-[11px] text-[#66736a] dark:text-muted-foreground">{variantStock === null ? "Stock general" : "Suma de variantes activas"}</p>
        </div>
        <div className={statCard}><p className={statLabel}>Orden</p><p className="mt-1 text-lg font-bold">{product.sortOrder}</p></div>
      </div>
      <div className="mt-6 border-t border-[#eef0ec] pt-5 dark:border-border">
        <h3 className="text-sm font-bold">Descripción</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#475467] dark:text-muted-foreground">{product.description}</p>
      </div>
    </div>
  );
}
