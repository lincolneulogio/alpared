"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { AdminCard, GhostButton, downloadCSV } from "@/components/admin";
import { adminGet, errorMessage } from "@/lib/admin/client-request";
import type { StatementLineStatus } from "@/lib/admin/suppliers/statement";
import type { SupplierStatementResponse } from "@/lib/admin/suppliers/statement-query";
import { formatPEN } from "@/lib/currency";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<StatementLineStatus, string> = {
  "anticipo-pendiente": "Anticipo por pagar",
  "saldo-pendiente": "Saldo por pagar",
  pagado: "Pagado",
  cancelado: "Pedido cancelado",
};

const STATUS_STYLES: Record<StatementLineStatus, string> = {
  "anticipo-pendiente": "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  "saldo-pendiente": "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  pagado: "bg-[#e8f0ea] text-[#1a7f4b] dark:bg-[#1b3427] dark:text-[#78c895]",
  cancelado: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
};

const soles = (cents: number) => formatPEN(cents / 100);
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("es-PE", { dateStyle: "medium" });

function Total({ label, cents, tone }: { label: string; cents: number; tone?: "due" | "warn" }) {
  return (
    <div className="rounded-lg bg-[#faf8f1] p-3 dark:bg-[#1b3427]">
      <p className="text-[11.5px] text-[#66736a] dark:text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-[16px] font-bold", tone === "due" && cents > 0 && "text-amber-700 dark:text-amber-300", tone === "warn" && cents > 0 && "text-red-700 dark:text-red-300")}>{soles(cents)}</p>
    </div>
  );
}

/** Lo pagado y lo debido al proveedor en todos sus pedidos, con exportación a CSV. */
export function SupplierStatementCard({ supplierId }: { supplierId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "supplier-statement", supplierId],
    queryFn: () => adminGet<SupplierStatementResponse>(`/api/admin/suppliers/${encodeURIComponent(supplierId)}/statement`, "No se pudo cargar el estado de cuenta"),
  });

  if (isLoading) return <AdminCard title="Estado de cuenta"><p className="text-[12.5px] text-[#66736a]">Cargando…</p></AdminCard>;
  if (error || !data) return <AdminCard title="Estado de cuenta"><p role="alert" className="text-[12.5px] text-red-700">{errorMessage(error, "No se pudo cargar el estado de cuenta")}</p></AdminCard>;

  const { totals, lines, supplier } = data;
  const exportCsv = () => downloadCSV(`estado-cuenta-${supplier.name}.csv`, [
    ["Pedido", "Fecha", "Artículo", "Cantidad", "Costo (S/)", "Anticipo (S/)", "Saldo (S/)", "Pagado (S/)", "Por pagar (S/)", "Estado"],
    ...lines.map((line) => [line.orderNumber, dateLabel(line.orderDate), line.productName, line.quantity,
      (line.costCents / 100).toFixed(2), (line.advanceCents / 100).toFixed(2), (line.balanceCents / 100).toFixed(2),
      (line.paidCents / 100).toFixed(2), (line.dueCents / 100).toFixed(2), STATUS_LABELS[line.status]]),
  ]);

  return (
    <AdminCard title={`Estado de cuenta · ${supplier.name}`}>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <Total label="Costo comprometido" cents={totals.costCents} />
        <Total label="Pagado" cents={totals.paidCents} />
        <Total label="Anticipos por pagar" cents={totals.advancesDueCents} tone="due" />
        <Total label="Saldos por pagar" cents={totals.balancesDueCents} tone="due" />
        <Total label="Pagado en pedidos cancelados" cents={totals.paidOnCancelledCents} tone="warn" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[12.5px] text-[#66736a] dark:text-muted-foreground">{lines.length} {lines.length === 1 ? "línea abastecida" : "líneas abastecidas"} · por pagar {soles(totals.dueCents)}</p>
        <GhostButton onClick={exportCsv} disabled={lines.length === 0} className="flex items-center gap-1.5 px-3 py-2 text-[12px]"><Download size={14} /> Exportar CSV</GhostButton>
      </div>

      {lines.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-[#66736a]">Este proveedor aún no tiene pedidos asignados.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[12.5px]">
            <thead className="text-[11.5px] uppercase text-[#66736a]">
              <tr><th className="py-2">Pedido</th><th>Artículo</th><th className="text-right">Costo</th><th className="text-right">Pagado</th><th className="text-right">Por pagar</th><th className="pl-3">Estado</th></tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] dark:divide-[#304036]">
              {lines.map((line) => (
                <tr key={line.itemId}>
                  <td className="py-2.5">
                    <Link href={`/panel/pedidos/${encodeURIComponent(line.orderId)}`} className="font-semibold text-primary hover:underline">{line.orderNumber}</Link>
                    <span className="block text-[11px] text-[#66736a]">{dateLabel(line.orderDate)}</span>
                  </td>
                  <td>{line.productName} <span className="text-[#66736a]">× {line.quantity}</span></td>
                  <td className="text-right">{soles(line.costCents)}</td>
                  <td className="text-right">{soles(line.paidCents)}</td>
                  <td className="text-right font-semibold">{soles(line.dueCents)}</td>
                  <td className="pl-3"><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_STYLES[line.status])}>{STATUS_LABELS[line.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}
