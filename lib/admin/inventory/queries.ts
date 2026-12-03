import { asc, count, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, productVariants, products } from "@/lib/db/schema/catalog";
import { inventoryMovements, inventorySettings } from "@/lib/db/schema/inventory";
import {
  DEFAULT_MIN_STOCK,
  groupVariants,
  presentMovement,
  presentProduct,
} from "@/lib/admin/inventory/presenters";

export const variantColumns = {
  id: productVariants.id,
  productId: productVariants.productId,
  name: productVariants.name,
  sku: productVariants.sku,
  stock: productVariants.stock,
  isActive: productVariants.isActive,
};

export async function readMinStock(): Promise<number> {
  const [threshold] = await db.select({ minStock: inventorySettings.minStock })
    .from(inventorySettings)
    .where(eq(inventorySettings.id, "default"))
    .limit(1);
  return threshold?.minStock ?? DEFAULT_MIN_STOCK;
}

export async function loadInventory() {
  await db.insert(inventorySettings).values({ id: "default" }).onConflictDoNothing();
  const [productRows, variantRows, movementRows, minStock, [onDemand]] = await Promise.all([
    db.select({
      id: products.id,
      name: products.name,
      category: categories.slug,
      categoryLabel: categories.name,
      stock: products.stock,
    })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.availability, "disponible"))
      .orderBy(asc(products.sortOrder), asc(products.name)),
    db.select(variantColumns).from(productVariants).orderBy(asc(productVariants.name)),
    db.select().from(inventoryMovements).orderBy(desc(inventoryMovements.createdAt)).limit(100),
    readMinStock(),
    db.select({ count: count() }).from(products).where(eq(products.availability, "bajo-pedido")),
  ]);

  const variantsByProduct = groupVariants(variantRows);
  return {
    products: productRows.map((product) => presentProduct(product, variantsByProduct.get(product.id) ?? [])),
    onDemandCount: onDemand?.count ?? 0,
    minStock,
    movements: movementRows.map(presentMovement),
  };
}

export async function saveMinStock(minStock: number) {
  const [settings] = await db.insert(inventorySettings)
    .values({ id: "default", minStock })
    .onConflictDoUpdate({ target: inventorySettings.id, set: { minStock, updatedAt: new Date() } })
    .returning({ minStock: inventorySettings.minStock });
  return settings;
}
