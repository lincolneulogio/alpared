import { Check } from "lucide-react";

import { AdminCard } from "@/components/admin";
import { PIPELINE_STAGES, pipelineStage } from "@/lib/orders/pipeline";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";

const FLOW = PIPELINE_STAGES.filter(({ id }) => id !== "cancelado" && id !== "adelanto-por-verificar");

/** Etapa actual del pedido dentro del flujo operativo y la siguiente acción. */
export function OrderStageCard({ order }: { order: AccountOrder }) {
  const stage = pipelineStage(order);
  const current = stage === "adelanto-por-verificar" ? "adelanto-pendiente" : stage;
  const currentIndex = FLOW.findIndex(({ id }) => id === current);
  const meta = PIPELINE_STAGES.find(({ id }) => id === stage);

  if (stage === "cancelado") {
    return <AdminCard title="Etapa de la operación"><p className="text-[13px]">Pedido cancelado.</p></AdminCard>;
  }
  return (
    <AdminCard title="Etapa de la operación">
      {meta?.action ? <p className="mb-3 rounded-lg bg-primary/5 p-2 text-[12.5px] font-semibold">Siguiente paso: {meta.action}.</p> : null}
      <ol className="space-y-1.5 text-[12.5px]">
        {FLOW.map((step, index) => {
          const done = index < currentIndex || stage === "cerrado";
          const active = index === currentIndex && stage !== "cerrado";
          return (
            <li key={step.id} className={cn("flex items-center gap-2", !done && !active && "text-[#929b94] dark:text-gray-400")}>
              <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                done ? "bg-primary text-white" : active ? "ring-2 ring-primary text-primary" : "bg-[#eef0ec] dark:bg-muted")}>
                {done ? <Check size={11} strokeWidth={3} /> : index + 1}
              </span>
              <span className={cn(active && "font-bold")}>{step.id === "adelanto-pendiente" && stage === "adelanto-por-verificar" ? "Adelanto por verificar" : step.label}</span>
            </li>
          );
        })}
      </ol>
    </AdminCard>
  );
}
