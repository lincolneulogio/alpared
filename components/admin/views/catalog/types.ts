import type { ProductTypeValue } from "@/lib/catalog/product-types";

export type Product = {
  id: string;
  name: string;
  description: string;
  highlights: string[];
  specifications: { label: string; value: string }[];
  categoryId: string;
  categoryName: string;
  supplierId: string | null;
  supplierName?: string | null;
  priceCents: number;
  costPriceCents?: number | null;
  unit: string | null;
  minOrderQuantity: number;
  availability: "disponible" | "bajo-pedido";
  type: ProductTypeValue;
  imageSrc: string;
  imageGallery: string[];
  stock: number;
  sortOrder: number;
  isActive: boolean;
};
export type Category = { id: string; name: string; isActive: boolean };
export type Supplier = { id: string; name: string; isActive: boolean };
export type ProductInput = Omit<
  Product,
  "id" | "categoryName" | "priceCents" | "stock" | "costPriceCents" | "supplierName"
> & { id?: string; price: number; costPrice?: number | null };

export type CategoryRow = Category & {
  slug: string;
  description: string | null;
  imageSrc: string;
  sortOrder: number;
  productCount: number;
};
export type CategoryInput = {
  id?: string;
  name: string;
  description: string | null;
  imageSrc: string;
  sortOrder: number;
  isActive: boolean;
};
