import type { ProductTypeValue } from "@/lib/catalog/product-types";
/* ─── Tipos del catálogo público ──────────────────────────────── */
export type CatalogCategory = string;
export type Availability = "disponible" | "bajo-pedido";
export type ProductType = ProductTypeValue;
export type SortKey = "relevantes" | "precio-menor" | "precio-mayor" | "nombre-az";
export type ViewMode = "grid" | "list";

export interface CatalogVariant {
  id: string;
  sku: string;
  name: string;
  price: string;
  priceValue: number;
  stock: number;
  imageUrl?: string;
}

export interface CatalogCertificate {
  id: string;
  name: string;
  type: string;
  url: string;
}

export interface CatalogProduct {
  id: string;
  slug?: string;
  name: string;
  description: string;
  highlights?: string[];
  specifications?: { label: string; value: string }[];
  averageRating?: number | null;
  reviewCount?: number;
  category: CatalogCategory;
  categoryLabel: string;
  price: string;
  priceValue: number;
  stock?: number;
  /** Cantidad mínima por pedido; 1 si no hay mínimo. */
  minOrderQuantity?: number;
  unit?: string;
  availability: Availability;
  availabilityLabel: string;
  type: ProductType;
  imageSrc: string;
  imageGallery?: string[];
  href: string;
  variants?: CatalogVariant[];
  certificates?: CatalogCertificate[];
}

export interface FacetOption<T extends string> {
  value: T;
  label: string;
  count: number;
}

export const AVAILABILITY_FACETS: Omit<FacetOption<Availability>, "count">[] = [
  { value: "disponible", label: "Disponible" },
  { value: "bajo-pedido", label: "Bajo pedido" },
];

export const TYPE_FACETS: Omit<FacetOption<ProductType>, "count">[] = [
  { value: "animal-vivo", label: "Animal vivo" },
  { value: "otros", label: "Otros" },
];

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "relevantes", label: "Más relevantes" },
  { value: "precio-menor", label: "Menor precio" },
  { value: "precio-mayor", label: "Mayor precio" },
  { value: "nombre-az", label: "Nombre A–Z" },
];

export const PRICE_LIMITS = { min: 0, max: 5000 } as const;
export const PAGE_SIZE = 8;
