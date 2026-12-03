import { and, asc, eq, gte, sql } from "drizzle-orm";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { categories, productVariants, products } from "@/lib/db/schema/catalog";
import { inventoryMovements } from "@/lib/db/schema/inventory";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";
import { presentMovement, presentProduct } from "@/lib/admin/inventory/presenters";
import { readMinStock, variantColumns } from "@/lib/admin/inventory/queries";
import type { MovementInput } from "@/lib/admin/inventory/schemas";

class InsufficientStockError extends Error {}
class ProductNotFoundError extends Error {}
class OnDemandProductError extends Error {}
class VariantRequiredError extends Error {}
class VariantNotFoundError extends Error {}

const ERROR_RESPONSES: ReadonlyArray<[new () => Error, string, number]> = [
  [ProductNotFoundError, "Artículo no encontrado.", 404],
  [OnDemandProductError, "Este artículo es bajo pedido: se compra al proveedor cuando el cliente lo pide y no lleva stock. Cámbialo a «Disponible» si ya tienes unidades guardadas.", 409],
  [VariantNotFoundError, "Variante no encontrada.", 404],
  [VariantRequiredError, "Este artículo se controla por variantes. Elige una.", 409],
  [InsufficientStockError, "El movimiento dejaría el stock por debajo de cero.", 409],
];

/** Traduce errores de dominio de inventario a respuesta HTTP; null si no es uno de ellos. */
export function inventoryErrorResponse(error: unknown): Response | null {
  for (const [ErrorClass, message, status] of ERROR_RESPONSES) {
    if (error instanceof ErrorClass) return Response.json({ error: message }, { status });
  }
  return null;
}

async function applyMovement(input: MovementInput, quantity: number, createdBy: string, createdAt: Date) {
  return db.transaction(async (tx) => {
    const [product] = await tx
      .select({ id: products.id, name: products.name, category: categories.slug, categoryLabel: categories.name, stock: products.stock, availability: products.availability })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.id, input.productId))
      .limit(1);

    if (!product) throw new ProductNotFoundError();
    if (product.availability === "bajo-pedido") throw new OnDemandProductError();

    const variantRows = await tx
      .select(variantColumns)
      .from(productVariants)
      .where(eq(productVariants.productId, product.id))
      .orderBy(asc(productVariants.name));

    const variantId = input.variantId ?? null;
    if (!variantId && variantRows.some((variant) => variant.isActive)) throw new VariantRequiredError();

    let nextStock = product.stock;
    let displayName = product.name;
    let movementVariantId: string | null = null;

    if (variantId) {
      const variant = variantRows.find((item) => item.id === variantId);
      if (!variant) throw new VariantNotFoundError();
      const [updated] = await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${quantity}` })
        .where(and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, product.id),
          gte(sql`${productVariants.stock} + ${quantity}`, 0),
        ))
        .returning({ stock: productVariants.stock });
      if (!updated) throw new InsufficientStockError();
      nextStock = updated.stock;
      displayName = `${product.name} · ${variant.name}`;
      movementVariantId = variant.id;
      variant.stock = updated.stock;
    } else {
      const [updated] = await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${quantity}` })
        .where(and(
          eq(products.id, input.productId),
          gte(sql`${products.stock} + ${quantity}`, 0),
        ))
        .returning({ stock: products.stock });
      if (!updated) throw new InsufficientStockError();
      nextStock = updated.stock;
      product.stock = updated.stock;
    }

    const id = ulid();
    await tx.insert(inventoryMovements).values({
      id,
      productId: product.id,
      variantId: movementVariantId,
      productName: displayName,
      orderId: null,
      type: input.type,
      quantity,
      reason: input.reason,
      createdBy,
      createdAt,
    });

    return {
      previousStock: nextStock - quantity,
      alertName: displayName,
      alertStock: nextStock,
      product: presentProduct(product, variantRows),
      movement: presentMovement({
        id,
        productId: product.id,
        productName: displayName,
        type: input.type,
        quantity,
        reason: input.reason,
        createdAt,
        createdBy,
      }),
    };
  });
}

/** Registra un movimiento de stock y avisa si cruza el mínimo configurado. */
export async function registerInventoryMovement(input: MovementInput, createdBy: string) {
  const quantity = input.type === "salida" ? -input.quantity : input.quantity;
  const minStock = await readMinStock();
  const result = await applyMovement(input, quantity, createdBy, new Date());

  if (result.previousStock > minStock && result.alertStock <= minStock) {
    await sendConfiguredAdminAlert(
      "stock",
      "Alerta de stock bajo",
      `${result.alertName}: quedan ${result.alertStock} unidades (mínimo configurado: ${minStock}).`,
    );
  }
  return { product: result.product, movement: result.movement };
}
