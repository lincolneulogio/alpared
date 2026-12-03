import { Stars } from "./Stars";

type Props = { average: number | null; published: number; unanswered: number };

function StatCard({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card">
      <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

export function ReviewStats({ average, published, unanswered }: Props): React.JSX.Element {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard label="Promedio publicado">
        <p className="mt-1 flex items-center gap-2 font-heading text-[22px] font-bold">
          {average !== null ? average.toFixed(1) : "—"}
          {average !== null ? <Stars rating={Math.round(average)} size={14} /> : null}
        </p>
      </StatCard>
      <StatCard label="Valoraciones publicadas">
        <p className="mt-1 font-heading text-[22px] font-bold">{published}</p>
      </StatCard>
      <StatCard label="Pendientes de respuesta">
        <p className="mt-1 font-heading text-[22px] font-bold">{unanswered}</p>
      </StatCard>
    </div>
  );
}
