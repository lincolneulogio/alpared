import { AdminCard } from "@/components/admin/ui";
import type { IncomeStatement } from "@/lib/finance/statement";
import { pen } from "./types";

/** Cuántos animales hay que vender al mes para no perder dinero. */
export function BreakEvenCard({ statement, fallbackContributionCents }: { statement: IncomeStatement; fallbackContributionCents: number }) {
  const contribution = statement.contributionPerAnimalCents ?? fallbackContributionCents;
  const breakEven = contribution > 0 ? Math.ceil(statement.fixedCostsCents / contribution) : null;
  const progress = breakEven ? Math.min(100, Math.round((statement.animals / breakEven) * 100)) : 0;
  return (
    <AdminCard title="Punto de equilibrio">
      <p className="text-[28px] font-bold leading-none">{breakEven ?? "—"} <span className="text-[13px] font-semibold text-[#66736a] dark:text-gray-300">animales / mes</span></p>
      <p className="mt-2 text-[12.5px] text-[#66736a] dark:text-gray-300">
        Costos fijos {pen(statement.fixedCostsCents)} ÷ contribución {pen(contribution)} por animal
        {statement.contributionPerAnimalCents === null ? " (referencial del plan: aún no hay ventas este mes)" : " (real del mes)"}.
      </p>
      {breakEven ? (
        <div className="mt-3">
          <div className="h-2 rounded-full bg-[#eef0ec] dark:bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Avance hacia el punto de equilibrio">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-[12px]">{statement.animals} de {breakEven} animales vendidos este mes.</p>
        </div>
      ) : <p className="mt-2 text-[12px] text-red-700">Con este margen no se cubren los costos fijos.</p>}
    </AdminCard>
  );
}
