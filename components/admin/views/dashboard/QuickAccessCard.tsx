import Link from "next/link";
import { Calculator, ClipboardList, Flame, Plus } from "lucide-react";
import { AdminCard } from "@/components/admin/ui";
import { adminHref } from "@/lib/admin/navigation";
import { StatusItem } from "./DashboardBits";
import type { YearlyState } from "./useYearlyReport";

interface QuickAccessCardProps {
  canOrders: boolean;
  canFinance: boolean;
  canProducts: boolean;
  yearly: YearlyState;
}

export function QuickAccessCard({ canOrders, canFinance, canProducts, yearly }: QuickAccessCardProps) {
  const { report, loading, error } = yearly;
  const quickLinks = [
    { allowed: canProducts, href: adminHref("/proveedores"), icon: <Plus size={15} />, label: "Crear artículo" },
    { allowed: canOrders, href: adminHref("/pedidos"), icon: <ClipboardList size={15} />, label: "Revisar pedidos" },
    { allowed: canFinance, href: adminHref("/finanzas"), icon: <Calculator size={15} />, label: "Ver finanzas del mes" },
  ].filter(({ allowed }) => allowed);
  const ready = !loading && !error;

  return (
    <AdminCard title="Accesos rápidos">
      <div className="grid gap-2">
        {quickLinks.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className="flex items-center gap-2.5 rounded-lg border border-[#e5e8e3] px-4 py-3 text-[13px] font-bold transition-colors hover:border-primary hover:text-primary dark:border-border dark:hover:text-[#78c895]"
          >
            <span className="text-primary">{a.icon}</span>
            {a.label}
          </Link>
        ))}
        {quickLinks.length === 0 ? <p className="text-[12px] text-[#66736a]">No hay accesos operativos habilitados.</p> : null}
      </div>
      {canOrders ? <div className="mt-4">
        <p className="flex items-center gap-1.5 text-[12.5px] font-bold">
          <Flame size={14} className="text-accent" /> Más vendidos este año
        </p>
        <ul className="mt-2 space-y-1.5 text-[12.5px]">
          {loading ? <StatusItem>Cargando ventas…</StatusItem> : null}
          {ready ? (report?.productSales ?? []).slice(0, 3).map((product, i) => (
            <li key={product.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{i + 1}. {product.name}</span>
              <span className="font-bold">{product.quantity} animales</span>
            </li>
          )) : null}
          {ready && (report?.productSales.length ?? 0) === 0 ? <StatusItem>Sin ventas este año.</StatusItem> : null}
          {error ? <StatusItem>No se pudo cargar el reporte.</StatusItem> : null}
        </ul>
      </div> : null}
    </AdminCard>
  );
}
