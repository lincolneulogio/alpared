import type { StockMovement } from "@/components/admin";
import { AdminCard } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<StockMovement["type"], string> = { entrada: "Entrada", salida: "Salida", ajuste: "Ajuste" };

export function MovementHistory({ movements, loading }: { movements: StockMovement[]; loading: boolean }) {
  return (
    <AdminCard title="Historial de movimientos">
      <ul className="max-h-[420px] space-y-3 overflow-y-auto thin-scroll">
        {movements.map((m) => (
          <li key={m.id} className="text-[12px]">
            <p className="flex items-center justify-between gap-2">
              <strong className="truncate">{m.productName}</strong>
              <span className={cn("font-bold whitespace-nowrap", m.qty >= 0 ? "text-[#1a7f4b] dark:text-green-400" : "text-red-600 dark:text-red-400")}>
                {m.qty >= 0 ? `+${m.qty}` : m.qty}
              </span>
            </p>
            <p className="text-[#66736a] dark:text-gray-300">{TYPE_LABEL[m.type]} · {m.reason}</p>
            <p className="text-[11px] text-[#929b94] dark:text-gray-300">{m.date} · {m.user}</p>
          </li>
        ))}
        {!loading && movements.length === 0 ? <li className="text-[12px] text-[#66736a]">Aún no hay movimientos registrados.</li> : null}
      </ul>
    </AdminCard>
  );
}
