import { z } from "zod";

import { SELLABLE_PRODUCT_TYPES } from "@/lib/catalog/product-types";
import { isSafeImageSource } from "@/lib/site/image-source";

export const productInput = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(5000),
  highlights: z.array(z.string().trim().min(1).max(200)).max(12),
  specifications: z
    .array(
      z
        .object({
          label: z.string().trim().min(1).max(100),
          value: z.string().trim().min(1).max(500),
        })
        .strict(),
    )
    .max(24),
  categoryId: z.string().min(1),
  supplierId: z.string().min(1).nullable().optional(),
  price: z.number().finite().min(0).max(2_000_000),
  costPrice: z.number().finite().min(0).max(2_000_000).nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  minOrderQuantity: z.number().int().min(1).max(10_000).optional(),
  // AlpaRed no tiene inventario propio: todo se vende bajo pedido y se confirma con el productor.
  availability: z.enum(["disponible", "bajo-pedido"]).transform(() => "bajo-pedido" as const),
  type: z.enum(SELLABLE_PRODUCT_TYPES, { message: "AlpaRed solo vende ovinos y camélidos: elige un tipo vigente." }),
  imageSrc: z.string().trim().min(1).max(1000).refine(isSafeImageSource),
  imageGallery: z
    .array(z.string().trim().min(1).max(1000).refine(isSafeImageSource))
    .min(1)
    .max(8)
    .optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productInput>;
export type ProductPatchInput = Partial<Omit<ProductInput, "id">>;

export const PRICE_BELOW_COST_ERROR =
  "El precio de venta al público debe ser mayor que el precio de compra al proveedor.";
