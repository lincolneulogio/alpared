/**
 * Tipos de artículo del catálogo.
 *
 * AlpaRed solo vende ovinos y camélidos. Los dos tipos retirados siguen en la
 * base de datos porque los usan pedidos antiguos, pero ya no se pueden
 * asignar a artículos ni mostrar en la tienda.
 */
export const PRODUCT_TYPES = ["animal-vivo", "lana-vellon", "fibra-procesada", "otros"] as const;
export type ProductTypeValue = (typeof PRODUCT_TYPES)[number];

export const SELLABLE_PRODUCT_TYPES = ["animal-vivo", "otros"] as const;
export type SellableProductType = (typeof SELLABLE_PRODUCT_TYPES)[number];

export const PRODUCT_TYPE_LABELS: Record<ProductTypeValue, string> = {
  "animal-vivo": "Animal vivo",
  "lana-vellon": "Tipo retirado",
  "fibra-procesada": "Tipo retirado",
  otros: "Otros",
};

export function isSellableProductType(type: string): type is SellableProductType {
  return (SELLABLE_PRODUCT_TYPES as readonly string[]).includes(type);
}
