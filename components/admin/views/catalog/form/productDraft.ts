import { isSellableProductType, type SellableProductType } from "@/lib/catalog/product-types";
import { isPriceAtOrBelowCost, toCents } from "@/lib/catalog/pricing";
import type { Category, Product, ProductInput } from "../types";

export const MAX_IMAGES = 8;

export type ProductDraft = {
  name: string;
  description: string;
  highlightsText: string;
  specificationsText: string;
  categoryId: string;
  supplierId: string;
  price: number;
  costPrice: number | null;
  unit: string;
  minOrderQuantity: number;
  availability: Product["availability"];
  type: SellableProductType;
  imageGallery: string[];
  sortOrder: number;
  isActive: boolean;
};

export type DraftSetter = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => void;

export function initialDraft(product: Product | undefined, categories: Category[], defaultSupplierId = ""): ProductDraft {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    highlightsText: (product?.highlights ?? []).join("\n"),
    specificationsText: (product?.specifications ?? []).map(({ label, value }) => `${label} | ${value}`).join("\n"),
    categoryId: product?.categoryId ?? categories.find((c) => c.isActive)?.id ?? "",
    supplierId: product?.supplierId ?? defaultSupplierId,
    price: product ? product.priceCents / 100 : 0,
    costPrice: product?.costPriceCents ? product.costPriceCents / 100 : null,
    unit: product?.unit ?? "",
    minOrderQuantity: product?.minOrderQuantity ?? 1,
    availability: product?.availability ?? "bajo-pedido",
    // Un artículo de un tipo retirado debe pasar a un tipo vigente al editarlo.
    type: product && isSellableProductType(product.type) ? product.type : "animal-vivo",
    imageGallery: product?.imageGallery?.length ? product.imageGallery : product?.imageSrc ? [product.imageSrc] : [],
    sortOrder: product?.sortOrder ?? 0,
    isActive: product?.isActive ?? true,
  };
}

export function isDraftPriceAtOrBelowCost({ price, costPrice }: ProductDraft): boolean {
  return isPriceAtOrBelowCost(Math.round(price * 100), toCents(costPrice));
}

export function isMinOrderQuantityValid(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 10000;
}

export function canContinueFrom(page: number, draft: ProductDraft): boolean {
  if (page === 0) return Boolean(draft.name.trim() && draft.description.trim() && draft.categoryId);
  if (page === 1) {
    return (
      Number.isFinite(draft.price) &&
      draft.price >= 0 &&
      !isDraftPriceAtOrBelowCost(draft) &&
      isMinOrderQuantityValid(draft.minOrderQuantity)
    );
  }
  return draft.imageGallery.length > 0;
}

function parseSpecifications(text: string): ProductInput["specifications"] {
  return text
    .split("\n")
    .map((line) => {
      const sep = line.indexOf("|");
      return sep < 0 ? null : { label: line.slice(0, sep).trim(), value: line.slice(sep + 1).trim() };
    })
    .filter((row): row is { label: string; value: string } => Boolean(row?.label && row.value));
}

export function buildProductInput(id: string, draft: ProductDraft): ProductInput {
  return {
    id,
    name: draft.name.trim(),
    description: draft.description.trim(),
    highlights: draft.highlightsText.split("\n").map((value) => value.trim()).filter(Boolean),
    specifications: parseSpecifications(draft.specificationsText),
    categoryId: draft.categoryId,
    supplierId: draft.supplierId || null,
    price: draft.price,
    costPrice: draft.costPrice,
    unit: draft.unit.trim() || null,
    minOrderQuantity: draft.minOrderQuantity,
    availability: draft.availability,
    type: draft.type,
    imageSrc: draft.imageGallery[0],
    imageGallery: draft.imageGallery,
    sortOrder: draft.sortOrder,
    isActive: draft.isActive,
  };
}
