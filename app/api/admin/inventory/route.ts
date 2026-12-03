import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";

import { ulid } from "ulid";
import { z } from "zod";


import { db } from "@/lib/db";
import { getSiteStaffSession, requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { categories, productVariants, products } from "@/lib/db/schema/catalog";
import { inventoryMovements, inventorySettings } from "@/lib/db/schema/inventory";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";

const thresholdInput = z.object({
  minStock: z.number().int().min(0).max(100_000),
}).strict();

const movementInput = z.object({
  productId: z.string().trim().min(1).max(128),
  variantId: z.string().trim().min(1).max(128).nullable().optional(),
  type: z.enum(["entrada", "salida", "ajuste"]),
  quantity: z.number().int().min(-100_000).max(100_000).refine((quantity) => quantity !== 0),
  reason: z.string().trim().min(1).max(300),
}).strict();

class InsufficientStockError extends Error {}
class ProductNotFoundError extends Error {}
class OnDemandProductError extends Error {}
class VariantRequiredError extends Error {}
class VariantNotFoundError extends Error {}

interface InventoryVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
}

interface InventoryProductRow {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  stock: number;
}

function groupVariants(rows: InventoryVariant[]) {
  const byProduct = new Map<string, InventoryVariant[]>();
  for (const row of rows) {
    const list = byProduct.get(row.productId) ?? [];
    list.push(row);
    byProduct.set(row.productId, list);
  }
  return byProduct;
}

function presentProduct(product: InventoryProductRow, variants: InventoryVariant[]) {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    categoryLabel: product.categoryLabel,
    stock: product.stock,
    variants: variants.map(({ id, name, sku, stock, isActive }) => ({ id, name, sku, stock, isActive })),
  };
}

async function requireSiteStaff() {
  return checkStaffAccess({ module: "inventory" });
}


function formatDate(date: Date) {
  return date.toLocaleString("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function GET() {
  const authError = await requireSiteStaff();
  if (authError) return authError;

  await db.insert(inventorySettings).values({ id: "default" }).onConflictDoNothing();
  const [productRows, variantRows, movementRows, [settings], [onDemand]] = await Promise.all([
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
    db.select({
      id: productVariants.id,
      productId: productVariants.productId,
      name: productVariants.name,
      sku: productVariants.sku,
      stock: productVariants.stock,
      isActive: productVariants.isActive,
    })
      .from(productVariants)
      .orderBy(asc(productVariants.name)),
    db.select().from(inventoryMovements).orderBy(desc(inventoryMovements.createdAt)).limit(100),
    db.select({ minStock: inventorySettings.minStock }).from(inventorySettings).where(eq(inventorySettings.id, "default")).limit(1),
    db.select({ count: count() }).from(products).where(eq(products.availability, "bajo-pedido")),
  ]);

  const variantsByProduct = groupVariants(variantRows);

  return Response.json({
    products: productRows.map((product) => presentProduct(product, variantsByProduct.get(product.id) ?? [])),
    onDemandCount: onDemand?.count ?? 0,
    minStock: settings?.minStock ?? 7,
    movements: movementRows.map((movement) => ({
      id: movement.id,
      productId: movement.productId,
      productName: movement.productName,
      type: movement.type,
      qty: movement.quantity,
      reason: movement.reason,
      date: formatDate(movement.createdAt),
      user: movement.createdBy,
    })),
  });
}

export async function PATCH(request: Request) {
  const authError = await requireSiteStaff();
  if (authError) return authError;

  const parsed = thresholdInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "El mínimo de stock debe ser un entero entre 0 y 100000." }, { status: 400 });
  }

  const [settings] = await db.insert(inventorySettings)
    .values({ id: "default", minStock: parsed.data.minStock })
    .onConflictDoUpdate({ target: inventorySettings.id, set: { minStock: parsed.data.minStock, updatedAt: new Date() } })
    .returning({ minStock: inventorySettings.minStock });

  return Response.json(settings, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession({ module: "inventory" });
  if (error) return error;
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const parsed = movementInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos de movimiento inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;
  if (input.type !== "ajuste" && input.quantity < 1) {
    return Response.json({ error: "La cantidad de entradas y salidas debe ser positiva." }, { status: 400 });
  }

  const quantity = input.type === "salida" ? -input.quantity : input.quantity;
  const [threshold] = await db.select({ minStock: inventorySettings.minStock })
    .from(inventorySettings)
    .where(eq(inventorySettings.id, "default"))
    .limit(1);
  const minStock = threshold?.minStock ?? 7;
  const createdAt = new Date();
  const createdBy = session.user.name || session.user.email;

  try {
    const result = await db.transaction(async (tx) => {
      const [product] = await tx
        .select({ id: products.id, name: products.name, category: categories.slug, categoryLabel: categories.name, stock: products.stock, availability: products.availability })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product) throw new ProductNotFoundError();
      if (product.availability === "bajo-pedido") throw new OnDemandProductError();

      const variantRows = await tx
        .select({
          id: productVariants.id,
          productId: productVariants.productId,
          name: productVariants.name,
          sku: productVariants.sku,
          stock: productVariants.stock,
          isActive: productVariants.isActive,
        })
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
        movement: {
          id,
          productId: product.id,
          productName: displayName,
          type: input.type,
          qty: quantity,
          reason: input.reason,
          date: formatDate(createdAt),
          user: createdBy,
        },
      };
    });

    if (result.previousStock > minStock && result.alertStock <= minStock) {
      await sendConfiguredAdminAlert(
        "stock",
        "Alerta de stock bajo",
        `${result.alertName}: quedan ${result.alertStock} unidades (mínimo configurado: ${minStock}).`,
      );
    }
    const { previousStock: _previousStock, alertName: _alertName, alertStock: _alertStock, ...response } = result;
    return Response.json(response, { status: 201 });
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      return Response.json({ error: "Artículo no encontrado." }, { status: 404 });
    }
    if (error instanceof OnDemandProductError) {
      return Response.json({ error: "Este artículo es bajo pedido: se compra al proveedor cuando el cliente lo pide y no lleva stock. Cámbialo a «Disponible» si ya tienes unidades guardadas." }, { status: 409 });
    }
    if (error instanceof VariantNotFoundError) {
      return Response.json({ error: "Variante no encontrada." }, { status: 404 });
    }
    if (error instanceof VariantRequiredError) {
      return Response.json({ error: "Este artículo se controla por variantes. Elige una." }, { status: 409 });
    }
    if (error instanceof InsufficientStockError) {
      return Response.json({ error: "El movimiento dejaría el stock por debajo de cero." }, { status: 409 });
    }
    throw error;
  }
}
