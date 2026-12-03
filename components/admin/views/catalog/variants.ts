export interface ProductVariantRow {
  id: string;
  sku: string;
  name: string;
  priceCents: number | null;
  stock: number;
  isActive: boolean;
}

export interface VariantDraft {
  sku: string;
  name: string;
  price: string;
  stock: string;
}

export const EMPTY_DRAFT: VariantDraft = { sku: "", name: "", price: "", stock: "0" };

export function draftError(draft: VariantDraft): string | null {
  if (!draft.sku.trim() || !draft.name.trim()) return "El código y el nombre son obligatorios.";
  const price = Number(draft.price);
  if (!Number.isFinite(price) || price <= 0) return "El precio en soles debe ser mayor que cero.";
  const stock = Number(draft.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) return "El stock inicial debe ser un entero entre 0 y 100000.";
  return null;
}
