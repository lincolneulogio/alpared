/**
 * En Zod 4, `schema.partial()` sigue aplicando los `.default()` aunque el
 * campo no venga en el cuerpo: un PATCH `{ isActive: false }` también
 * devolvería `sortOrder: 0`, y uno sin `isActive` lo volvería a `true`.
 *
 * Esta función conserva solo los campos que el cliente envió de verdad, para
 * que una actualización parcial no sobrescriba datos con valores por defecto.
 */
export function onlyProvided<T extends Record<string, unknown>>(parsed: T, raw: unknown): Partial<T> {
  if (typeof raw !== "object" || raw === null) return {};
  return Object.fromEntries(
    Object.entries(parsed).filter(([key]) => Object.prototype.hasOwnProperty.call(raw, key)),
  ) as Partial<T>;
}
