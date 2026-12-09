"use client";

import { useState } from "react";

import { AdminCard, adminInput } from "@/components/admin/ui";
import { totalFixedCostsCents } from "@/lib/finance/settings";
import { BreakEvenCard } from "./finance/BreakEvenCard";
import { FinanceSettingsCard } from "./finance/FinanceSettingsCard";
import { IncomeStatementCard } from "./finance/IncomeStatementCard";
import { ScenarioSimulator } from "./finance/ScenarioSimulator";
import { TreasuryCard } from "./finance/TreasuryCard";
import { useFinanceReport } from "./finance/useFinanceReport";

/** Contribución por animal del plan de negocios (S/ 50 de margen − S/ 10 de flete). */
const PLAN_CONTRIBUTION_CENTS = 4_000;

function limaMonth(): string {
  return new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 7);
}

export function FinanzasView() {
  const [month, setMonth] = useState(limaMonth);
  const { data, isLoading, isError, refetch, save } = useFinanceReport(month);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="block text-[12px] font-bold">
          Mes
          <input type="month" value={month} max={limaMonth()} onChange={(event) => event.target.value && setMonth(event.target.value)} className={`${adminInput} mt-1 w-44`} />
        </label>
        <p className="max-w-xl text-[12px] text-[#66736a] dark:text-gray-300">
          AlpaRed gana por la diferencia entre el precio del productor y el de venta. Aquí ves si ese margen cubre el flete, los costos fijos y los impuestos.
        </p>
      </div>

      {isLoading ? <AdminCard><p className="text-[13px]">Cargando finanzas…</p></AdminCard> : null}
      {isError ? (
        <AdminCard><p role="alert" className="text-[13px]">No se pudo cargar el reporte. <button type="button" className="font-bold underline" onClick={() => void refetch()}>Reintentar</button></p></AdminCard>
      ) : null}

      {data ? <>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <IncomeStatementCard statement={data.statement} taxRate={data.settings.incomeTaxRate} />
          <div className="space-y-5">
            <BreakEvenCard statement={data.statement} fallbackContributionCents={PLAN_CONTRIBUTION_CENTS} />
            <TreasuryCard treasury={data.treasury} />
          </div>
        </div>
        <ScenarioSimulator
          fixedCostsCents={totalFixedCostsCents(data.settings)}
          logisticsPerAnimalCents={data.settings.logisticsPerAnimalCents}
          incomeTaxRate={data.settings.incomeTaxRate}
          wholesale={data.wholesale}
        />
        <FinanceSettingsCard
          key={JSON.stringify([data.settings, data.wholesale])}
          settings={data.settings}
          wholesale={data.wholesale}
          saving={save.isPending}
          onSave={save.mutateAsync}
        />
      </> : null}
    </div>
  );
}
