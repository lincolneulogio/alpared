import { AdminCard } from "@/components/admin/ui";
import type { TreasuryPosition } from "@/lib/finance/treasury";
import { pen } from "./types";

/** El dinero cobrado no es ganancia: separa lo que corresponde a los productores. */
export function TreasuryCard({ treasury }: { treasury: TreasuryPosition }) {
  const rows = [
    { label: "Cobrado a clientes en pedidos abiertos", value: treasury.collectedCents },
    { label: "Saldos por cobrar contra entrega", value: treasury.receivableCents },
    { label: "Anticipos por pagar a productores", value: treasury.supplierAdvancesDueCents },
    { label: "Saldos por pagar a productores", value: treasury.supplierBalancesDueCents },
  ];
  return (
    <AdminCard title="Caja de operaciones en curso">
      <p className="mb-3 text-[12px] text-[#66736a] dark:text-gray-300">{treasury.activeOrders} pedidos abiertos con adelanto confirmado.</p>
      <dl className="space-y-1.5 text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-2">
            <dt className="text-[#66736a] dark:text-gray-300">{row.label}</dt>
            <dd className="font-semibold">{pen(row.value)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 font-bold text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
          <dt>Dinero en caja que pertenece a productores</dt>
          <dd>{pen(treasury.committedToSuppliersCents)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[11.5px] text-[#66736a] dark:text-gray-300">No dispongas de este monto: se paga a los productores al avanzar cada pedido.</p>
    </AdminCard>
  );
}
