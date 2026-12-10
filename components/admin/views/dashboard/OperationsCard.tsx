import Link from "next/link";

import { AdminCard } from "@/components/admin/ui";
import { adminHref } from "@/lib/admin/navigation";
import { PIPELINE_STAGES, type PipelineStage } from "@/lib/orders/pipeline";
import { StatusItem } from "./DashboardBits";

const HIDDEN = new Set(["cerrado", "cancelado"]);

/** Pedidos en curso por etapa del flujo operativo (plan de negocios, cap. III). */
export function OperationsCard({ counts: loaded, loading }: { counts: Record<PipelineStage, number> | undefined; loading: boolean }) {
  const counts = loaded ?? (Object.fromEntries(PIPELINE_STAGES.map(({ id }) => [id, 0])) as Record<PipelineStage, number>);
  const pending = PIPELINE_STAGES.filter(({ id }) => !HIDDEN.has(id) && counts[id] > 0);

  return (
    <AdminCard title="Operaciones por atender">
      <ul className="space-y-2.5">
        {loading ? <StatusItem>Cargando pedidos…</StatusItem> : null}
        {!loading && pending.map((stage) => (
          <li key={stage.id}>
            <Link
              href={`${adminHref("/pedidos")}?etapa=${stage.id}`}
              className="flex items-start justify-between gap-2 rounded-lg text-[12.5px] hover:text-primary"
            >
              <span className="min-w-0">
                <span className="block font-semibold">{stage.label}</span>
                <span className="block text-[11.5px] text-[#66736a] dark:text-gray-300">{stage.action}</span>
              </span>
              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:text-[#a6d7b2]">
                {counts[stage.id]}
              </span>
            </Link>
          </li>
        ))}
        {!loading && pending.length === 0 ? <StatusItem>No hay operaciones pendientes.</StatusItem> : null}
      </ul>
      {!loading ? (
        <p className="mt-3 border-t border-[#eef0ec] pt-2 text-[11.5px] text-[#66736a] dark:border-border dark:text-gray-300">
          {counts.cerrado} operaciones cerradas · {counts.cancelado} canceladas
        </p>
      ) : null}
    </AdminCard>
  );
}
