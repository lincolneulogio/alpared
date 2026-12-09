import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { userFavorites } from "@/lib/db/schema/account";
import { products } from "@/lib/db/schema/catalog";
import { cartItems } from "@/lib/db/schema/commerce";
import { orderItems } from "@/lib/db/schema/orders";

export type DeleteProductResult = "deleted" | "not-found" | "has-orders";

/**
 * Elimina un artículo que nunca se vendió. Variantes, reseñas y certificados se
 * borran en cascada; carritos y favoritos no tienen FK y se limpian aquí. Si ya
 * figura en pedidos se conserva para no romper el historial.
 */
export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  return db.transaction(async (tx) => {
    const [product] = await tx.select({ id: products.id }).from(products).where(eq(products.id, id)).limit(1);
    if (!product) return "not-found";

    const [ordered] = await tx.select({ id: orderItems.id }).from(orderItems)
      .where(eq(orderItems.productId, id)).limit(1);
    if (ordered) return "has-orders";

    await tx.delete(cartItems).where(eq(cartItems.productId, id));
    await tx.delete(userFavorites).where(eq(userFavorites.productId, id));
    await tx.delete(products).where(eq(products.id, id));
    return "deleted";
  });
}
