/**
 * Descuento por volumen (plan de negocios, cap. II): a partir de cierta
 * cantidad de animales en un mismo pedido se descuenta un monto fijo por
 * animal. Sustituye a los cupones: se calcula siempre en el servidor.
 */

export interface WholesalePolicy {
  /** Animales mínimos en el pedido para aplicar el descuento. */
  minAnimals: number;
  /** Descuento por animal, en céntimos. */
  discountPerAnimalCents: number;
}

export const DEFAULT_WHOLESALE_POLICY: WholesalePolicy = {
  minAnimals: 600,
  discountPerAnimalCents: 800,
};

export function totalAnimals(lines: readonly { qty: number }[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/** Descuento mayorista del pedido; nunca supera el subtotal. */
export function wholesaleDiscountCents(
  animals: number,
  subtotalCents: number,
  policy: WholesalePolicy = DEFAULT_WHOLESALE_POLICY,
): number {
  if (policy.minAnimals <= 0 || policy.discountPerAnimalCents <= 0) return 0;
  if (animals < policy.minAnimals) return 0;
  return Math.min(subtotalCents, animals * policy.discountPerAnimalCents);
}

/** Normaliza la política guardada; valores inválidos vuelven al valor por defecto. */
export function normalizeWholesalePolicy(saved: unknown): WholesalePolicy {
  const input = (saved && typeof saved === "object" ? saved : {}) as Partial<WholesalePolicy>;
  const valid = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
  return {
    minAnimals: valid(input.minAnimals) ? input.minAnimals : DEFAULT_WHOLESALE_POLICY.minAnimals,
    discountPerAnimalCents: valid(input.discountPerAnimalCents) ? input.discountPerAnimalCents : DEFAULT_WHOLESALE_POLICY.discountPerAnimalCents,
  };
}
