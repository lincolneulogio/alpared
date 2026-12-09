/**
 * Parámetros financieros del negocio (plan de negocios, cap. IV). Se guardan
 * en `site_config.settings.finance` (nunca en el snapshot público) y se
 * editan en el módulo Finanzas.
 */

export interface FixedCost {
  id: string;
  label: string;
  amountCents: number;
}

export interface FinanceSettings {
  /** Costos fijos mensuales de la estructura operativa. */
  fixedCosts: FixedCost[];
  /** Flete y SENASA estimados por animal, cuando el pedido no registra el real. */
  logisticsPerAnimalCents: number;
  /** Tasa estimada del Impuesto a la Renta, en porcentaje (p. ej. 10 en el RMT). */
  incomeTaxRate: number;
}

export const DEFAULT_FIXED_COSTS: FixedCost[] = [
  { id: "marketing", label: "Publicidad y marketing", amountCents: 10_000 },
  { id: "contador", label: "Contador externo", amountCents: 10_000 },
  { id: "hosting", label: "Hosting, dominio y mantenimiento", amountCents: 5_000 },
  { id: "internet", label: "Internet", amountCents: 6_000 },
  { id: "telefonia", label: "Telefonía", amountCents: 4_000 },
  { id: "utiles", label: "Útiles y administración", amountCents: 4_000 },
];

export const DEFAULT_FINANCE_SETTINGS: FinanceSettings = {
  fixedCosts: DEFAULT_FIXED_COSTS,
  logisticsPerAnimalCents: 1_000,
  incomeTaxRate: 10,
};

function nonNegativeInt(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

/** Completa lo guardado con los valores por defecto y descarta datos inválidos. */
export function normalizeFinanceSettings(saved: unknown): FinanceSettings {
  const input = (saved && typeof saved === "object" ? saved : {}) as Partial<FinanceSettings>;
  const fixedCosts = Array.isArray(input.fixedCosts)
    ? input.fixedCosts.filter((cost): cost is FixedCost =>
      Boolean(cost) && typeof cost.id === "string" && typeof cost.label === "string"
      && Number.isSafeInteger(cost.amountCents) && cost.amountCents >= 0)
    : DEFAULT_FIXED_COSTS;
  const rate = typeof input.incomeTaxRate === "number" && input.incomeTaxRate >= 0 && input.incomeTaxRate <= 100
    ? input.incomeTaxRate
    : DEFAULT_FINANCE_SETTINGS.incomeTaxRate;
  return {
    fixedCosts,
    logisticsPerAnimalCents: nonNegativeInt(input.logisticsPerAnimalCents, DEFAULT_FINANCE_SETTINGS.logisticsPerAnimalCents),
    incomeTaxRate: rate,
  };
}

export function totalFixedCostsCents(settings: Pick<FinanceSettings, "fixedCosts">): number {
  return settings.fixedCosts.reduce((sum, cost) => sum + cost.amountCents, 0);
}
