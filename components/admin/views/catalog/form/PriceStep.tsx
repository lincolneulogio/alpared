import { adminInput } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { Field as FormField } from "@/components/admin/ui/fields";
import { isDraftPriceAtOrBelowCost, isMinOrderQuantityValid, type DraftSetter, type ProductDraft } from "./productDraft";
import { targetSalePriceCents, TARGET_MONTHLY_ANIMALS, TARGET_NET_PER_ANIMAL_CENTS } from "@/lib/catalog/target-price";

type ProductPricing = { fixedCostsCents: number; logisticsPerAnimalCents: number; incomeTaxRate: number };
type PriceStepProps = { draft: ProductDraft; set: DraftSetter; noun: string; isNew: boolean; pricing: ProductPricing | null; pricingError: boolean };

export function PriceStep({ draft, set, noun, pricing, pricingError }: PriceStepProps) {
  const { costPrice, price, minOrderQuantity } = draft;
  const belowCost = isDraftPriceAtOrBelowCost(draft);
  const minValid = isMinOrderQuantityValid(minOrderQuantity);
  const suggestedPriceCents = pricing && costPrice !== null && costPrice > 0
    ? targetSalePriceCents({
      supplierCostCents: Math.round(costPrice * 100),
      logisticsPerAnimalCents: pricing.logisticsPerAnimalCents,
      fixedCostsCents: pricing.fixedCostsCents,
      incomeTaxRate: pricing.incomeTaxRate,
    })
    : null;

  return (
    <div className="space-y-4">
      <FormField
        label="Precio del productor (S/)"
        hint="Cuánto pide el productor por cada animal. Es tu costo interno: el cliente nunca lo ve. Se propone al confirmar cada pedido y sirve para calcular tu margen."
      >
        <input type="number" min="0" step="0.01" value={costPrice ?? ""} onChange={(e) => set("costPrice", e.target.value ? Number(e.target.value) : null)} className={`${adminInput} mt-2`} placeholder="Ej. 290.00" />
      </FormField>
      <FormField
        label="Precio de venta al público (S/) *"
        hint="El precio final que verá y pagará el cliente en la tienda. Es lo que tú, como empresa, cobras por cada unidad."
      >
        <input type="number" min="0" step="0.01" value={price} onChange={(e) => set("price", Number(e.target.value))} className={`${adminInput} mt-2`} />
      </FormField>
      {costPrice !== null && costPrice > 0 && (
        <div role={belowCost ? "alert" : undefined} className={`rounded-lg border p-3 ${belowCost ? "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-900/20" : "border-primary/20 bg-primary/5"}`}>
          <p className="text-[12px] text-[#475467] dark:text-muted-foreground">
            <span className="font-bold">Margen comercial por animal: </span>
            <span className={`font-bold ${belowCost ? "text-red-700 dark:text-red-300" : "text-primary dark:text-[#78c895]"}`}>{formatPEN(price - costPrice)}</span>
          </p>
          <p className={`mt-1 text-[11.5px] ${belowCost ? "font-semibold text-red-700 dark:text-red-300" : "text-[#66736a] dark:text-muted-foreground"}`}>
            {belowCost
              ? `El precio de venta al público debe ser mayor que ${formatPEN(costPrice)}, lo que pagas al productor. Corrígelo para continuar.`
              : "Precio de venta menos precio del productor. Aún debe cubrir el flete, SENASA y los costos fijos."}
          </p>
        </div>
      )}
      {suggestedPriceCents !== null && pricing ? (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3" role="note">
          <p className="text-[12px] font-bold text-[#17251c] dark:text-foreground">Precio sugerido para apuntar a {formatPEN(TARGET_NET_PER_ANIMAL_CENTS / 100)} netos por animal</p>
          <p className="mt-1 text-[11.5px] text-[#66736a] dark:text-muted-foreground">
            Considera el costo completo del proveedor, flete/SENASA de {formatPEN(pricing.logisticsPerAnimalCents / 100)}, costos fijos repartidos entre {TARGET_MONTHLY_ANIMALS} animales ({formatPEN(Math.ceil(pricing.fixedCostsCents / TARGET_MONTHLY_ANIMALS) / 100)} por animal) e impuesto estimado de {pricing.incomeTaxRate}%. No descuenta la comisión de Culqi, que aún no está configurada en Finanzas.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <strong className="text-primary dark:text-[#78c895]">{formatPEN(suggestedPriceCents / 100)}</strong>
            <button type="button" onClick={() => set("price", suggestedPriceCents / 100)} className="text-[12px] font-bold text-primary underline dark:text-[#78c895]">Usar precio sugerido</button>
          </div>
        </div>
      ) : pricingError ? (
        <p role="status" className="text-[11.5px] text-amber-700">No se pudieron cargar los parámetros financieros; el precio sugerido no está disponible.</p>
      ) : pricing && costPrice !== null && costPrice > 0 && pricing.incomeTaxRate >= 100 ? (
        <p role="alert" className="text-[11.5px] text-red-700">No se puede estimar este precio con una tasa de impuesto del 100%.</p>
      ) : null}
      <FormField
        label="Unidad"
        hint="En qué se mide el precio: por ejemplo kg, ejemplar u ovillo. Se muestra junto al precio, como «S/ 45.00 / kg»."
      >
        <input maxLength={40} value={draft.unit} onChange={(e) => set("unit", e.target.value)} placeholder="kg, unidad…" className={`${adminInput} mt-2`} />
      </FormField>
      <FormField
        label="Pedido mínimo"
        hint={`La menor cantidad que un cliente puede comprar de este ${noun}, en la unidad de arriba. Usa 1 si no hay mínimo. Útil para lotes: por ejemplo, 10 animales.`}
      >
        <input type="number" min={1} max={10000} step={1} value={Number.isNaN(minOrderQuantity) ? "" : minOrderQuantity} onChange={(e) => set("minOrderQuantity", e.target.value === "" ? Number.NaN : Number(e.target.value))} aria-invalid={!minValid} className={`${adminInput} mt-2`} />
        {!minValid && <span role="alert" className="mt-1 block text-[11.5px] font-semibold text-red-700 dark:text-red-300">Ingresa un número entero entre 1 y 10000.</span>}
      </FormField>
      <p role="note" className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-[12px] text-[#475467] dark:text-muted-foreground">
        <strong className="text-[#17251c] dark:text-foreground">Venta bajo pedido.</strong> AlpaRed no mantiene animales en stock:
        cuando el cliente pide, confirmas la disponibilidad con el productor y se lo compras tras recibir el adelanto del 50 %.
      </p>
    </div>
  );
}
