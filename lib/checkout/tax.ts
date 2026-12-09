/**
 * La venta de ovinos y camélidos vivos está exonerada del IGV (Apéndice I de
 * la Ley del IGV). Por eso los pedidos se registran con base = total e IGV 0.
 * El Impuesto a la Renta se estima aparte en el módulo de Finanzas.
 * Debe validarlo un contador antes de emitir comprobantes electrónicos.
 */
export const IGV_RATE = 0.18;

export const IGV_EXEMPT_LABEL = "Operación exonerada de IGV";

export interface IgvSplit {
  baseCents: number;
  igvCents: number;
}

/** Desglose tributario de un pedido de animales vivos: exonerado de IGV. */
export function exemptTaxSplit(totalCents: number): IgvSplit {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError("El total en céntimos debe ser un entero no negativo.");
  }
  return { baseCents: totalCents, igvCents: 0 };
}

/** Solo para pedidos antiguos registrados con IGV incluido. */
export function splitInclusiveIgv(totalCents: number, rate = IGV_RATE): IgvSplit {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError("El total en céntimos debe ser un entero no negativo.");
  }
  const baseCents = Math.round(totalCents / (1 + rate));
  return { baseCents, igvCents: totalCents - baseCents };
}
