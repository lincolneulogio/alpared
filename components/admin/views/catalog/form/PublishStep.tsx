import type { ReactNode } from "react";
import { adminInput } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import type { Category } from "../types";
import { Field as FormField, Hint } from "@/components/admin/ui/fields";
import type { DraftSetter, ProductDraft } from "./productDraft";

function SummaryRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[#66736a] dark:text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 font-bold">{children}</dd>
    </div>
  );
}

type PublishStepProps = { draft: ProductDraft; set: DraftSetter; noun: string; categories: Category[] };

export function PublishStep({ draft, set, noun, categories }: PublishStepProps) {
  const { costPrice, price } = draft;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#e8ece6] bg-[#f8faf6] p-4 dark:border-border dark:bg-[#17211a]">
        <dl className="space-y-2 text-[12.5px]">
          <SummaryRow term="Nombre">{draft.name || "—"}</SummaryRow>
          <SummaryRow term="Categoría">{categories.find((c) => c.id === draft.categoryId)?.name ?? "—"}</SummaryRow>
          <SummaryRow term="Precio de venta al público">{formatPEN(price)}</SummaryRow>
          {costPrice !== null && (
            <>
              <SummaryRow term="Precio de compra al proveedor">{formatPEN(costPrice)}</SummaryRow>
              <div>
                <dt className="text-[#66736a] dark:text-muted-foreground">Margen antes de flete, costos fijos e impuestos</dt>
                <dd className="mt-0.5 font-bold text-primary dark:text-[#78c895]">{formatPEN(price - costPrice)}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      <FormField label="Orden del catálogo" hint={`Posición del ${noun} en la tienda: los números más bajos aparecen primero. Usa 0 si no te importa el orden.`}>
        <input type="number" min="0" value={draft.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} className={`${adminInput} mt-2`} />
      </FormField>

      <label className="flex items-start gap-2 rounded-xl border border-[#e8ece6] bg-[#f8faf6] p-3 text-[12.5px] font-bold dark:border-border dark:bg-[#17211a]">
        <input type="checkbox" checked={draft.isActive} onChange={(e) => set("isActive", e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#164b2d]" />
        <span>
          Publicado en el catálogo
          <Hint>Si está marcado, los clientes pueden ver y comprar el {noun}. Desmárcalo para guardarlo como borrador sin publicarlo.</Hint>
        </span>
      </label>
    </div>
  );
}
