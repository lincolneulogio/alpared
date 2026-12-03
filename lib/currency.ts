export const CURRENCY_CODE = "PEN" as const;

const penFormatter = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: CURRENCY_CODE,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPEN(amountInSoles: number): string {
  return penFormatter.format(amountInSoles);
}

export function solesFromCents(amountInCents: number): number {
  if (!Number.isSafeInteger(amountInCents)) {
    throw new RangeError("El monto en céntimos debe ser un entero seguro.");
  }

  return amountInCents / 100;
}

export function centsFromSoles(amountInSoles: number): number {
  if (!Number.isFinite(amountInSoles) || amountInSoles < 0) {
    throw new RangeError("El monto en soles es inválido.");
  }
  const cents = Math.round((amountInSoles + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError("El monto en soles es demasiado grande.");
  }
  return cents;
}

export function formatPENCents(amountInCents: number): string {
  return formatPEN(solesFromCents(amountInCents));
}

/** Etiqueta corta para ejes. Por debajo de S/ 1 000 muestra soles; desde ahí, miles. */
export function formatChartSoles(amountInSoles: number): string {
  if (!Number.isFinite(amountInSoles)) return "S/\u00a00";
  const absolute = Math.abs(amountInSoles);
  if (absolute < 1000) {
    const whole = Math.round(amountInSoles);
    if (Math.abs(amountInSoles - whole) < 0.005) return `S/\u00a0${whole}`;
    return `S/\u00a0${amountInSoles.toFixed(2)}`;
  }
  const thousands = amountInSoles / 1000;
  const digits = absolute >= 10_000 ? 0 : 1;
  return `S/\u00a0${thousands.toFixed(digits)}\u00a0mil`;
}
