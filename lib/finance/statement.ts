/**
 * Estado de resultados y punto de equilibrio (plan de negocios,
 * cap. IV). Funciones puras: reciben los pedidos ya agregados.
 */

export interface OrderEconomics {
  animals: number;
  /** Venta neta del pedido (total cobrado al cliente). */
  revenueCents: number;
  /** null si falta el costo del proveedor en alguna línea. */
  supplierCostCents: number | null;
  /** Flete y SENASA reales; null si aún no se registró. */
  logisticsCostCents: number | null;
}

export interface StatementParams {
  fixedCostsCents: number;
  /** Se usa cuando el pedido no tiene el costo logístico registrado. */
  logisticsPerAnimalCents: number;
  incomeTaxRate: number;
}

export interface IncomeStatement {
  orders: number;
  animals: number;
  revenueCents: number;
  supplierCostCents: number;
  logisticsCostCents: number;
  /** Pedidos cuyo flete se estimó con el valor por animal. */
  estimatedLogisticsOrders: number;
  /** Pedidos excluidos por no tener costo del proveedor. */
  missingCostOrders: number;
  grossMarginCents: number;
  contributionCents: number;
  fixedCostsCents: number;
  resultBeforeTaxCents: number;
  incomeTaxCents: number;
  netResultCents: number;
  contributionPerAnimalCents: number | null;
  breakEvenAnimals: number | null;
}

/** Impuesto a la Renta estimado; no hay impuesto sobre pérdidas. */
export function incomeTaxCents(resultBeforeTaxCents: number, ratePercent: number): number {
  return resultBeforeTaxCents > 0 ? Math.round(resultBeforeTaxCents * ratePercent / 100) : 0;
}

/** Animales que hay que vender al mes para cubrir los costos fijos. */
export function breakEvenAnimals(fixedCostsCents: number, contributionPerAnimalCents: number): number | null {
  if (contributionPerAnimalCents <= 0) return null;
  return Math.round((fixedCostsCents / contributionPerAnimalCents) * 100) / 100;
}

export function incomeStatement(orders: readonly OrderEconomics[], params: StatementParams): IncomeStatement {
  let animals = 0;
  let revenueCents = 0;
  let supplierCostCents = 0;
  let logisticsCostCents = 0;
  let estimatedLogisticsOrders = 0;
  let missingCostOrders = 0;
  let counted = 0;
  for (const order of orders) {
    if (order.supplierCostCents === null) {
      missingCostOrders += 1;
      continue;
    }
    counted += 1;
    animals += order.animals;
    revenueCents += order.revenueCents;
    supplierCostCents += order.supplierCostCents;
    if (order.logisticsCostCents === null) {
      estimatedLogisticsOrders += 1;
      logisticsCostCents += order.animals * params.logisticsPerAnimalCents;
    } else {
      logisticsCostCents += order.logisticsCostCents;
    }
  }
  const grossMarginCents = revenueCents - supplierCostCents;
  const contributionCents = grossMarginCents - logisticsCostCents;
  const resultBeforeTaxCents = contributionCents - params.fixedCostsCents;
  const tax = incomeTaxCents(resultBeforeTaxCents, params.incomeTaxRate);
  const contributionPerAnimalCents = animals > 0 ? Math.round(contributionCents / animals) : null;
  return {
    orders: counted,
    animals,
    revenueCents,
    supplierCostCents,
    logisticsCostCents,
    estimatedLogisticsOrders,
    missingCostOrders,
    grossMarginCents,
    contributionCents,
    fixedCostsCents: params.fixedCostsCents,
    resultBeforeTaxCents,
    incomeTaxCents: tax,
    netResultCents: resultBeforeTaxCents - tax,
    contributionPerAnimalCents,
    breakEvenAnimals: contributionPerAnimalCents === null ? null : breakEvenAnimals(params.fixedCostsCents, contributionPerAnimalCents),
  };
}
