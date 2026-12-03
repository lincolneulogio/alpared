import { AdminCard } from "@/components/admin/ui";
import { StatusBadge } from "@/components/cuenta";
import type { AuditEntry } from "@/components/admin/data";
import type { AccountOrder } from "@/lib/store/account-store";
import type { LowStockLine } from "@/lib/admin/inventory-stock";
import { adminHref } from "@/lib/admin/navigation";
import { CardLink, StatusItem } from "./DashboardBits";
import type { YearlyState } from "./useYearlyReport";

export function InventoryAlertsCard({ lowStock }: { lowStock: LowStockLine[] }) {
  return (
    <AdminCard title="Alertas de inventario">
      <ul className="space-y-2.5">
        {lowStock.slice(0, 5).map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2 text-[12.5px]">
            <span className="truncate font-semibold">{p.name}</span>
            <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600">
              {p.stock} disp.
            </span>
          </li>
        ))}
        {lowStock.length === 0 ? <StatusItem>Sin alertas.</StatusItem> : null}
      </ul>
    </AdminCard>
  );
}

export function StaffActivityCard({ audit }: { audit: AuditEntry[] }) {
  return (
    <AdminCard title="Actividad del personal">
      <ul className="space-y-2.5 text-[12.5px]">
        {audit.slice(0, 4).map((a) => (
          <li key={a.id}>
            <p className="font-semibold">{a.user}</p>
            <p className="text-[#66736a] dark:text-gray-300">{a.action}</p>
            <p className="text-[11px] text-[#929b94] dark:text-gray-400">{a.date}</p>
          </li>
        ))}
        {audit.length === 0 ? <li className="text-[#66736a] dark:text-gray-300">Sin actividad registrada.</li> : null}
      </ul>
      <CardLink href={adminHref("/auditoria")} className="mt-3">Ver auditoría</CardLink>
    </AdminCard>
  );
}

export function CategoryShareCard({ yearly }: { yearly: YearlyState }) {
  const { report, loading, error } = yearly;
  const ready = !loading && !error;
  return (
    <AdminCard title="Por categoría">
      <ul className="space-y-2">
        {loading ? <StatusItem>Cargando ventas…</StatusItem> : null}
        {ready ? (report?.salesByCategory ?? []).map((category) => (
          <li key={category.label} className="text-[12.5px]">
            <p className="flex justify-between">
              <span className="font-semibold">{category.label}</span>
              <span className="font-bold">{category.value}%</span>
            </p>
            <div className="mt-1 h-2 rounded-full bg-[#f4f6f0]">
              <div className="h-2 rounded-full bg-accent" style={{ width: `${category.value}%` }} />
            </div>
          </li>
        )) : null}
        {ready && (report?.salesByCategory.length ?? 0) === 0 ? <StatusItem>Sin ventas este año.</StatusItem> : null}
        {error ? <StatusItem>No se pudo cargar el reporte.</StatusItem> : null}
      </ul>
    </AdminCard>
  );
}

export function LastOrderCard({ order }: { order: AccountOrder }) {
  return (
    <AdminCard title="Último pedido">
      <p className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-bold">
        <span className="min-w-0 break-all">#{order.id}</span>
        <StatusBadge status={order.status} />
      </p>
    </AdminCard>
  );
}
