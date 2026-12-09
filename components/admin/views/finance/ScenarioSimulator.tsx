"use client";

import { useState } from "react";

import { AdminCard, adminInput } from "@/components/admin/ui";
import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import { simulateScenario } from "@/lib/finance/statement";
import { cn } from "@/lib/utils";
import { inputToCents, pen } from "./types";

// Promedios del plan de negocios: 150 animales, S/ 57 000 de ventas y S/ 49 500 de compras.
const PLAN_SALE_PRICE = "380.00";
const PLAN_PURCHASE_PRICE = "330.00";
const VOLUMES = [150, 300, 500, 600];

interface Props {
  fixedCostsCents: number;
  logisticsPerAnimalCents: number;
  incomeTaxRate: number;
  wholesale: WholesalePolicy;
}

/** Análisis de sensibilidad: resultado mensual según el volumen y los precios promedio. */
export function ScenarioSimulator({ fixedCostsCents, logisticsPerAnimalCents, incomeTaxRate, wholesale }: Props) {
  const [sale, setSale] = useState(PLAN_SALE_PRICE);
  const [purchase, setPurchase] = useState(PLAN_PURCHASE_PRICE);
  const [logistics, setLogistics] = useState((logisticsPerAnimalCents / 100).toFixed(2));
  const salePriceCents = inputToCents(sale);
  const purchasePriceCents = inputToCents(purchase);
  const logisticsCents = inputToCents(logistics);
  const valid = salePriceCents !== null && purchasePriceCents !== null && logisticsCents !== null;

  const rows = valid ? VOLUMES.map((animals) => {
    const discount = wholesale.minAnimals > 0 && animals >= wholesale.minAnimals ? wholesale.discountPerAnimalCents : 0;
    return {
      animals,
      discount,
      result: simulateScenario(
        { animals, salePriceCents, purchasePriceCents, logisticsPerAnimalCents: logisticsCents, discountPerAnimalCents: discount },
        { fixedCostsCents, incomeTaxRate },
      ),
    };
  }) : [];

  const field = (label: string, value: string, set: (value: string) => void) => (
    <label className="block text-[12px] font-bold">
      {label}
      <input inputMode="decimal" value={value} onChange={(event) => set(event.target.value)} aria-invalid={inputToCents(value) === null} className={`${adminInput} mt-1`} />
    </label>
  );

  return (
    <AdminCard title="Simulador de escenarios">
      <div className="grid gap-3 sm:grid-cols-3">
        {field("Precio de venta promedio (S/)", sale, setSale)}
        {field("Precio del productor promedio (S/)", purchase, setPurchase)}
        {field("Flete y SENASA por animal (S/)", logistics, setLogistics)}
      </div>
      {!valid ? <p role="alert" className="mt-3 text-[12px] text-red-700">Ingresa importes válidos.</p> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-[12.5px]">
            <thead>
              <tr className="border-b border-[#eef0ec] text-left text-[#66736a] dark:border-border dark:text-gray-300">
                <th className="py-2 font-semibold">Animales / mes</th>
                <th className="py-2 text-right font-semibold">Ventas</th>
                <th className="py-2 text-right font-semibold">Contribución / animal</th>
                <th className="py-2 text-right font-semibold">Antes de impuestos</th>
                <th className="py-2 text-right font-semibold">Neto estimado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ animals, discount, result }) => (
                <tr key={animals} className="border-b border-[#f4f6f0] dark:border-border">
                  <td className="py-2 font-bold">{animals}{discount ? <span className="ml-1 text-[11px] font-normal text-primary">(− {pen(discount)} mayorista)</span> : null}</td>
                  <td className="py-2 text-right">{pen(result.revenueCents)}</td>
                  <td className="py-2 text-right">{pen(result.contributionPerAnimalCents)}</td>
                  <td className={cn("py-2 text-right", result.resultBeforeTaxCents < 0 && "text-red-600")}>{pen(result.resultBeforeTaxCents)}</td>
                  <td className={cn("py-2 text-right font-bold", result.netResultCents < 0 && "text-red-600")}>{pen(result.netResultCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11.5px] text-[#66736a] dark:text-gray-300">
            Usa los costos fijos ({pen(fixedCostsCents)}) y la tasa de impuesto ({incomeTaxRate} %) configurados abajo. Desde {wholesale.minAnimals} animales se aplica el descuento mayorista.
          </p>
        </div>
      )}
    </AdminCard>
  );
}
