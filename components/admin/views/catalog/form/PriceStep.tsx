import { adminInput } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { outOfStockLabel } from "@/lib/catalog/terminology";
import { Field as FormField } from "@/components/admin/ui/fields";
import { isDraftPriceAtOrBelowCost, isMinOrderQuantityValid, type DraftSetter, type ProductDraft } from "./productDraft";

type PriceStepProps = { draft: ProductDraft; set: DraftSetter; noun: string; isNew: boolean };

export function PriceStep({ draft, set, noun, isNew }: PriceStepProps) {
  const { costPrice, price, minOrderQuantity } = draft;
  const belowCost = isDraftPriceAtOrBelowCost(draft);
  const minValid = isMinOrderQuantityValid(minOrderQuantity);

  return (
    <div className="space-y-4">
      <FormField
        label="Precio de compra al proveedor (S/)"
        hint="Cuánto te cobra el proveedor por cada unidad. Es tu costo interno: el cliente nunca lo ve. Opcional, pero sirve para calcular tu ganancia."
      >
        <input type="number" min="0" step="0.01" value={costPrice ?? ""} onChange={(e) => set("costPrice", e.target.value ? Number(e.target.value) : null)} className={`${adminInput} mt-2`} placeholder="Ej. 290.00" />
      </FormField>
      <FormField
        label="Precio de venta al público (S/) *"
        hint="El precio final que verá y pagará el cliente en la tienda. Es lo que tú, como empresa, cobras por cada unidad."
      >
        <input required type="number" min="0" step="0.01" value={price} onChange={(e) => set("price", Number(e.target.value))} className={`${adminInput} mt-2`} />
      </FormField>
      {costPrice !== null && costPrice > 0 && (
        <div role={belowCost ? "alert" : undefined} className={`rounded-lg border p-3 ${belowCost ? "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-900/20" : "border-primary/20 bg-primary/5"}`}>
          <p className="text-[12px] text-[#475467] dark:text-muted-foreground">
            <span className="font-bold">Tu ganancia por unidad: </span>
            <span className={`font-bold ${belowCost ? "text-red-700 dark:text-red-300" : "text-primary dark:text-[#78c895]"}`}>{formatPEN(price - costPrice)}</span>
          </p>
          <p className={`mt-1 text-[11.5px] ${belowCost ? "font-semibold text-red-700 dark:text-red-300" : "text-[#66736a] dark:text-muted-foreground"}`}>
            {belowCost
              ? `El precio de venta al público debe ser mayor que ${formatPEN(costPrice)}, lo que pagas al proveedor. Corrígelo para continuar.`
              : "Precio de venta menos precio de compra al proveedor."}
          </p>
        </div>
      )}
      <FormField
        label="Unidad"
        hint="En qué se mide el precio: por ejemplo kg, ejemplar u ovillo. Se muestra junto al precio, como «S/ 45.00 / kg»."
      >
        <input maxLength={40} value={draft.unit} onChange={(e) => set("unit", e.target.value)} placeholder="kg, unidad…" className={`${adminInput} mt-2`} />
      </FormField>
      <FormField
        label="Pedido mínimo"
        hint={`La menor cantidad que un cliente puede comprar de este ${noun}, en la unidad de arriba. Usa 1 si no hay mínimo. Si el stock es menor que este número, el ${noun} no se podrá comprar.`}
      >
        <input type="number" min={1} max={10000} step={1} value={Number.isNaN(minOrderQuantity) ? "" : minOrderQuantity} onChange={(e) => set("minOrderQuantity", e.target.value === "" ? Number.NaN : Number(e.target.value))} aria-invalid={!minValid} className={`${adminInput} mt-2`} />
        {!minValid && <span role="alert" className="mt-1 block text-[11.5px] font-semibold text-red-700 dark:text-red-300">Ingresa un número entero entre 1 y 10000.</span>}
      </FormField>
      <FormField
        label="Disponibilidad"
        hint="«Bajo pedido» (lo normal): no lo tienes guardado; cuando el cliente pide, se lo compras al proveedor. Siempre se puede vender. «Disponible»: ya lo compraste y lo tienes; se controla en Inventario y se agota cuando el stock llega a 0."
      >
        <select value={draft.availability} onChange={(e) => set("availability", e.target.value === "disponible" ? "disponible" : "bajo-pedido")} className={`${adminInput} mt-2`}>
          <option value="bajo-pedido">Bajo pedido</option>
          <option value="disponible">Disponible (tengo stock)</option>
        </select>
      </FormField>
      {draft.availability === "disponible" && isNew && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
          Un {noun} nuevo empieza con 0 unidades, así que en la tienda aparecerá como «{outOfStockLabel(draft.type)}». Después de guardarlo, registra una entrada en Inventario con las unidades que tienes.
        </p>
      )}
    </div>
  );
}
