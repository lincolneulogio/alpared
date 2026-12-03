/** IGV vigente en Perú. Los precios de la tienda ya incluyen el impuesto. */
export const IGV_RATE = 0.18;

export interface IgvSplit {
  baseCents: number;
  igvCents: number;
}

export function splitInclusiveIgv(totalCents: number, rate = IGV_RATE): IgvSplit {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError("El total en céntimos debe ser un entero no negativo.");
  }
  const baseCents = Math.round(totalCents / (1 + rate));
  return { baseCents, igvCents: totalCents - baseCents };
}
