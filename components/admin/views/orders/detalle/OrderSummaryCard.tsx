import Image from "next/image";
import { AdminCard } from "@/components/admin";
import { formatPEN } from "@/components/cart/CartContext";
import { orderMargin } from "@/lib/orders/margin";
import type { AccountOrder } from "@/lib/store/account-store";

function MarginSection({ order }: { order: AccountOrder }) {
  const margin = orderMargin(
    order.lines.map((line) => ({
      lineTotalCents: line.lineTotalCents,
      qty: line.qty,
      supplierUnitCostCents: line.supplierUnitCostCents ?? null,
    })),
    Math.round((order.discount ?? 0) * 100),
  );
  const logisticsCents = order.logisticsCost == null ? null : Math.round(order.logisticsCost * 100);
  const contributionCents = margin.marginCents === null || logisticsCents === null ? null : margin.marginCents - logisticsCents;

  return (
    <dl className="mt-3 space-y-1 border-t border-dashed border-[#e5e8e3] pt-3 text-[13px] dark:border-border" aria-label="Margen del pedido">
      <div className="flex justify-between">
        <dt className="text-[#66736a] dark:text-gray-300">Compra a productores</dt>
        <dd className="font-semibold">
          {margin.missingCostLines === order.lines.length ? "No registrado" : formatPEN(margin.costCents / 100)}
        </dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-[#66736a] dark:text-gray-300">Margen comercial</dt>
        <dd className="font-semibold">
          {margin.marginCents === null
            ? "—"
            : `${formatPEN(margin.marginCents / 100)}${margin.marginRate === null ? "" : ` (${margin.marginRate}%)`}`}
        </dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-[#66736a] dark:text-gray-300">Flete y SENASA</dt>
        <dd className="font-semibold">{logisticsCents === null ? "No registrado" : formatPEN(logisticsCents / 100)}</dd>
      </div>
      <div className="flex justify-between font-bold">
        <dt>Margen de contribución</dt>
        <dd className={contributionCents !== null && contributionCents < 0 ? "text-red-600 dark:text-red-300" : "text-primary dark:text-[#a6d7b2]"}>
          {contributionCents === null ? "—" : formatPEN(contributionCents / 100)}
        </dd>
      </div>
      {margin.missingCostLines > 0 ? (
        <p className="text-[12px] text-[#66736a] dark:text-gray-300">
          Registra el precio del productor de {margin.missingCostLines === 1 ? "1 línea" : `${margin.missingCostLines} líneas`} al confirmar el pedido para ver el margen.
        </p>
      ) : null}
    </dl>
  );
}

export function OrderSummaryCard({ order }: { order: AccountOrder }) {
  const animals = order.lines.reduce((sum, line) => sum + line.qty, 0);
  return (
    <AdminCard title={`Pedido ${order.number} · ${order.dateLabel}`}>
      <ul className="space-y-4">
        {order.lines.map((line) => (
          <li key={line.productId} className="flex items-center gap-3">
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              <Image src={line.imageSrc} alt="" fill sizes="56px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold">{line.productName}</span>
              <span className="text-[12px] text-[#66736a] dark:text-gray-300">Cant.: {line.qty} · {formatPEN(line.unitPriceCents / 100)} c/u</span>
            </span>
            <span className="text-[13px] font-bold">{formatPEN(line.lineTotalCents / 100)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1 border-t border-[#eef0ec] pt-3 text-[13px] dark:border-border">
        <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">Subtotal ({animals} animales)</dt><dd className="font-semibold">{formatPEN(order.subtotal)}</dd></div>
        {order.discount ? <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">Descuento mayorista</dt><dd className="font-semibold">−{formatPEN(order.discount)}</dd></div> : null}
        <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">Flete</dt><dd className="font-semibold">{order.shipping === 0 ? "Incluido" : formatPEN(order.shipping)}</dd></div>
        <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">IGV</dt><dd className="font-semibold">{order.igv ? formatPEN(order.igv) : "Exonerado"}</dd></div>
        <div className="flex justify-between rounded-lg bg-[#faf8f1] px-3 py-2.5 font-bold text-[#17251c] dark:bg-muted dark:text-foreground"><dt>Total</dt><dd className="text-[14px]">{formatPEN(order.total)}</dd></div>
      </dl>
      <MarginSection order={order} />
    </AdminCard>
  );
}
