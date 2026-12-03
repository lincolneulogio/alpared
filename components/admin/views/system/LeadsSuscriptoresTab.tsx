import { useMemo } from "react";
import { Download } from "lucide-react";

import { AdminCard, AdminSearch, GhostButton } from "@/components/admin";
import { downloadCSV } from "@/components/admin/ui";
import { dateLabel, type Subscriber } from "./leadsTypes";
import { ToolbarCard } from "./ToolbarCard";

type Props = {
  subscribers: Subscriber[];
  activeCount: number;
  query: string;
  onQueryChange: (value: string) => void;
  busy: string | null;
  onToggle: (subscriber: Subscriber) => void;
};

export function LeadsSuscriptoresTab({ subscribers, activeCount, query, onQueryChange, busy, onToggle }: Props): React.JSX.Element {
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return subscribers.filter((item) => !term || item.email.toLowerCase().includes(term));
  }, [subscribers, query]);

  const exportCsv = () => downloadCSV("suscriptores-newsletter.csv", [
    ["Correo", "Estado", "Fecha de suscripción"],
    ...filtered.map((item) => [item.email, item.active ? "Activo" : "Dado de baja", dateLabel(item.createdAt)]),
  ]);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <ToolbarCard><AdminSearch value={query} onChange={onQueryChange} placeholder="Buscar correo…" /></ToolbarCard>
        <GhostButton className="px-3 py-2 text-[12px]" onClick={exportCsv}><Download size={13} /> Exportar CSV</GhostButton>
      </div>
      <AdminCard title={`${subscribers.length} suscriptores · ${activeCount} activos`}>
        {filtered.length ? (
          <ul className="divide-y divide-[#eef0ec] dark:divide-border">
            {filtered.map((subscriber) => (
              <li key={subscriber.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="block text-[13px] font-bold">{subscriber.email}</span>
                  <span className="text-[11px] text-[#66736a] dark:text-gray-300">Suscrito el {dateLabel(subscriber.createdAt)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className={`text-[11px] font-bold ${subscriber.active ? "text-[#1a7f4b]" : "text-[#929b94]"}`}>{subscriber.active ? "Activo" : "Dado de baja"}</span>
                  <button type="button" className="rounded-lg border border-[#e5e8e3] px-3 py-2 text-[11.5px] font-bold hover:border-primary hover:text-primary disabled:opacity-50 dark:border-border" disabled={busy === subscriber.id} onClick={() => onToggle(subscriber)}>
                    {subscriber.active ? "Dar de baja" : "Reactivar"}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="py-6 text-center text-[13px] text-[#66736a]">No hay suscriptores que coincidan.</p>}
      </AdminCard>
    </>
  );
}
