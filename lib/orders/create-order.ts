import "server-only";

import { and, eq, inArray } from "drizzle-orm";
import { ulid } from "ulid";

import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import { db } from "@/lib/db";
import { userNotifications, userPrefs } from "@/lib/db/schema/account";
import { categories, productVariants, products } from "@/lib/db/schema/catalog";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { assertCheckoutAllowed } from "@/lib/orders/checkout-guard";
import type { OrderInput } from "@/lib/orders/checkout-input";
import type { DbTransaction } from "@/lib/orders/db-transaction";
import { CheckoutError, UNAVAILABLE_MESSAGE, orderTotals, priceOrderLines } from "@/lib/orders/order-pricing";

type ProductRow = typeof products.$inferSelect & { category: typeof categories.$inferSelect };
type VariantRow = typeof productVariants.$inferSelect;

export interface CreateOrderParams {
  input: OrderInput;
  userId: string;
  ipHash: string | null;
  confirmationTokenHash: string;
  wholesale: WholesalePolicy;
}

async function loadCatalog(tx: DbTransaction, productIds: string[]) {
  const rows = await tx
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(inArray(products.id, productIds), eq(products.isActive, true), eq(categories.isActive, true)));
  if (rows.length !== productIds.length) throw new CheckoutError(UNAVAILABLE_MESSAGE, 409);

  const variantRows = await tx
    .select()
    .from(productVariants)
    .where(and(inArray(productVariants.productId, productIds), eq(productVariants.isActive, true)));
  const variantsByProduct = new Map<string, VariantRow[]>();
  for (const variant of variantRows) {
    variantsByProduct.set(variant.productId, [...(variantsByProduct.get(variant.productId) ?? []), variant]);
  }
  const productsById = new Map<string, ProductRow>(rows.map((row) => [row.product.id, { ...row.product, category: row.category }]));
  return { productsById, variantsByProduct };
}

async function notifyOrderReceived(tx: DbTransaction, userId: string, orderId: string, number: string): Promise<void> {
  const [preference] = await tx.select({ prefs: userPrefs.prefs }).from(userPrefs).where(eq(userPrefs.userId, userId)).limit(1);
  const notificationPrefs = preference?.prefs as Record<string, boolean> | undefined;
  if (notificationPrefs?.estado === false) return;
  await tx.insert(userNotifications).values({
    id: ulid(),
    userId,
    orderId,
    title: "Pedido recibido",
    text: `Recibimos tu solicitud ${number}. Confirmaremos la disponibilidad con el productor antes de habilitar el adelanto del 50 %.`,
    type: "pedidos",
  });
}

/**
 * Registra una solicitud de pedido bajo pedido: aplica el límite anti-abuso,
 * valora las líneas con el catálogo vigente y guarda pedido, líneas y aviso
 * al cliente en una sola transacción. Lanza `CheckoutError` o
 * `CheckoutRateLimitError` si la solicitud no es válida.
 */
export async function createOrder(params: CreateOrderParams) {
  const { input, userId, ipHash, confirmationTokenHash, wholesale } = params;
  return db.transaction(async (tx) => {
    await assertCheckoutAllowed(tx, { email: input.buyer.email, ipHash });

    const productIds = [...new Set(input.lines.map((line) => line.productId))];
    const { productsById, variantsByProduct } = await loadCatalog(tx, productIds);
    const lines = priceOrderLines(input.lines, productsById, variantsByProduct).map((line) => ({ ...line, id: ulid() }));
    const totals = orderTotals(lines, wholesale);

    const id = ulid();
    const createdAt = new Date();
    const number = `#AR-${createdAt.getFullYear()}-${id}`;

    await tx.insert(orders).values({
      id,
      userId,
      number,
      status: "pendiente",
      inventoryCommitted: false,
      sourcingStatus: "pendiente",
      checkoutIpHash: ipHash,
      buyerName: input.buyer.name,
      buyerEmail: input.buyer.email,
      buyerPhone: input.buyer.phone,
      buyerDni: input.buyer.dni,
      documentKind: input.buyer.documentKind,
      buyerRuc: input.buyer.ruc,
      buyerBusinessName: input.buyer.businessName,
      shippingDepartment: input.shipping.department,
      shippingProvince: input.shipping.province,
      shippingDistrict: input.shipping.district,
      shippingAddress: input.shipping.address,
      shippingMethod: input.shipping.method,
      paymentMethod: input.payment,
      paymentReference: input.paymentReference || null,
      confirmationTokenHash,
      acceptedTerms: true,
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      couponCode: null,
      depositCents: totals.depositCents,
      shippingCents: totals.shippingCents,
      taxBaseCents: totals.taxBaseCents,
      igvCents: totals.igvCents,
      totalCents: totals.totalCents,
      createdAt,
    });

    await notifyOrderReceived(tx, userId, id, number);

    await tx.insert(orderItems).values(lines.map((line) => ({
      id: line.id,
      orderId: id,
      productId: line.product.id,
      productName: line.product.name,
      productSlug: line.product.slug,
      productDescription: line.product.description,
      categorySlug: line.product.category.slug,
      categoryName: line.product.category.name,
      imageSrc: line.product.imageSrc,
      unit: line.product.unit,
      availability: line.product.availability,
      type: line.product.type,
      variantId: line.variant?.id ?? null,
      variantName: line.variant?.name ?? "",
      sku: line.variant?.sku ?? "",
      quantity: line.qty,
      unitPriceCents: line.unitPriceCents,
      lineTotalCents: line.lineTotalCents,
    })));

    return { id, number, createdAt, lines, totals };
  });
}

export type CreatedOrder = Awaited<ReturnType<typeof createOrder>>;
