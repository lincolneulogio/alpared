/**
 * Margen de una venta: lo cobrado menos el costo pagado al proveedor.
 * Funciones puras, sin dependencias de infraestructura.
 */

export interface MarginLine {
  lineTotalCents: number;
  qty: number;
  /** Costo unitario acordado con el proveedor; null si no está registrado. */
  supplierUnitCostCents: number | null;
}

export interface OrderMargin {
  /** Venta de las líneas menos el descuento aplicado. */
  revenueCents: number;
  /** Costo de las líneas que tienen costo registrado. */
  costCents: number;
  /** null si alguna línea no tiene costo: el margen sería engañoso. */
  marginCents: number | null;
  /** Margen sobre la venta, en porcentaje con un decimal. */
  marginRate: number | null;
  missingCostLines: number;
}

export function lineCostCents(line: MarginLine): number | null {
  return line.supplierUnitCostCents === null ? null : line.supplierUnitCostCents * line.qty;
}

export function marginRate(marginCents: number, revenueCents: number): number | null {
  if (revenueCents <= 0) return null;
  return Math.round((marginCents / revenueCents) * 1000) / 10;
}

export function orderMargin(lines: readonly MarginLine[], discountCents = 0): OrderMargin {
  let salesCents = 0;
  let costCents = 0;
  let missingCostLines = 0;
  for (const line of lines) {
    salesCents += line.lineTotalCents;
    const cost = lineCostCents(line);
    if (cost === null) missingCostLines += 1;
    else costCents += cost;
  }
  const revenueCents = salesCents - discountCents;
  const marginCents = missingCostLines === 0 ? revenueCents - costCents : null;
  return {
    revenueCents,
    costCents,
    marginCents,
    marginRate: marginCents === null ? null : marginRate(marginCents, revenueCents),
    missingCostLines,
  };
}
