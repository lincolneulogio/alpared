/** Convierte soles a céntimos. Un costo vacío o 0 equivale a "sin costo registrado" (null). */
export function toCents(value: number | null | undefined): number | null {
  return value ? Math.round(value * 100) : null;
}

/**
 * Regla única de margen: un artículo no puede venderse al costo o por debajo.
 * La usan el formulario del panel (aviso inmediato) y la API (validación real).
 */
export function isPriceAtOrBelowCost(priceCents: number, costPriceCents: number | null): boolean {
  return costPriceCents !== null && priceCents <= costPriceCents;
}
