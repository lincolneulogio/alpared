import { createHash, randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { after } from "next/server";
import { ulid } from "ulid";
import { z } from "zod";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { categories, productVariants, products } from "@/lib/db/schema/catalog";
import { coupons } from "@/lib/db/schema/commerce";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { userNotifications, userPrefs } from "@/lib/db/schema/account";
import { formatPEN, solesFromCents } from "@/lib/currency";
import { couponDiscountCents } from "@/lib/checkout/coupons";
import { splitInclusiveIgv } from "@/lib/checkout/tax";
import { orderQuantityRange } from "@/lib/checkout/stock-policy";
import { isValidUbigeo } from "@/lib/geo/ubigeo";
import { getStoreSettings } from "@/lib/site/queries";
import { notifyAdminNewOrder } from "@/lib/orders/admin-mail";
import { sendOrderReceivedEmail } from "@/lib/orders/customer-mail";
import { culqiConfigured } from "@/lib/payments/culqi";
import {
  CheckoutRateLimitError,
  assertCheckoutAllowed,
  checkoutIpHash,
  clientIp,
} from "@/lib/orders/checkout-guard";

const orderInput = z
  .object({
    lines: z
      .array(
        z
          .object({
            productId: z.string().trim().min(1).max(128),
            variantId: z.string().trim().min(1).max(128).nullable().optional(),
            qty: z.number().int().min(1).max(10000),
          })
          .strict(),
      )
      .min(1)
      .max(50)
      .superRefine((lines, context) => {
        const productIds = new Set<string>();
        for (const [index, line] of lines.entries()) {
          const key = `${line.productId}:${line.variantId ?? ""}`;
          if (productIds.has(key)) {
            context.addIssue({
              code: "custom",
              message: "No se permiten artículos duplicados en el pedido.",
              path: [index, "productId"],
            });
          }
          productIds.add(key);
        }
      }),
    buyer: z
      .object({
        name: z.string().trim().min(2).max(160),
        email: z.string().trim().email().max(254),
        phone: z.string().trim().min(7).max(30),
        dni: z.string().trim().max(8).optional().default(""),
        documentKind: z.enum(["boleta", "factura"]).default("boleta"),
        ruc: z.string().trim().max(11).optional().default(""),
        businessName: z.string().trim().max(160).optional().default(""),
      })
      .strict()
      .superRefine((buyer, context) => {
        if (buyer.documentKind === "factura" && !/^\d{11}$/.test(buyer.ruc)) {
          context.addIssue({ code: "custom", message: "La factura requiere un RUC de 11 dígitos.", path: ["ruc"] });
        }
        if (buyer.documentKind === "factura" && buyer.businessName.trim().length < 2) {
          context.addIssue({ code: "custom", message: "La factura requiere la razón social.", path: ["businessName"] });
        }
        if (buyer.dni && !/^\d{8}$/.test(buyer.dni)) {
          context.addIssue({ code: "custom", message: "El DNI debe tener 8 dígitos.", path: ["dni"] });
        }
      }),
    shipping: z
      .object({
        department: z.string().trim().min(1).max(100),
        province: z.string().trim().min(1).max(100),
        district: z.string().trim().min(1).max(100),
        address: z.string().trim().min(5).max(500),
        method: z.enum(["nacional", "recojo"]),
      })
      .strict()
      .refine(
        (shipping) => isValidUbigeo(shipping.department, shipping.province, shipping.district),
        { message: "Selecciona un departamento, provincia y distrito válidos.", path: ["district"] },
      ),
    payment: z.enum(["yape", "transferencia", "efectivo", "tarjeta"]),
    paymentReference: z.string().trim().max(120).optional().default(""),
    couponCode: z.string().trim().max(40).optional().default(""),
    acceptedTerms: z.literal(true),
  })
  .strict();

class UnavailableProductError extends Error {}
class QuantityOutOfRangeError extends Error {}
class CouponError extends Error {}

function formatOrderDate(date: Date) {
  return date.toLocaleString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function POST(request: Request) {
  const { session, error: sessionError } = await requireCustomerSession();
  if (sessionError) return sessionError;
  const parsed = orderInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      {
        error: "Los datos del pedido son inválidos.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const input = parsed.data;
  if (input.buyer.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return Response.json({ error: "Usa el correo de tu cuenta para registrar el pedido." }, { status: 400 });
  }
  if (input.shipping.method !== "nacional") {
    return Response.json({ error: "La entrega se coordina en la dirección indicada." }, { status: 400 });
  }
  if (input.payment === "efectivo") {
    return Response.json({ error: "El pago debe realizarse antes de la compra al proveedor. Elige otro método." }, { status: 400 });
  }
  if (input.paymentReference) {
    return Response.json({ error: "No realices el pago hasta que confirmemos la disponibilidad." }, { status: 400 });
  }
  const settings = await getStoreSettings();
  if (!settings.paymentMethods[input.payment]) {
    return Response.json({ error: "El método de pago seleccionado no está disponible" }, { status: 400 });
  }
  if (input.payment === "tarjeta" && !culqiConfigured()) {
    return Response.json({ error: "El pago con tarjeta no está configurado. Falta la llave secreta de Culqi." }, { status: 503 });
  }
  const userId = session.user.id;
  const accessToken = randomBytes(32).toString("base64url");
  const confirmationTokenHash = createHash("sha256").update(accessToken).digest("hex");
  const ip = clientIp(request);
  const ipHash = ip ? checkoutIpHash(ip) : null;

  try {
    const order = await db.transaction(async (tx) => {
      await assertCheckoutAllowed(tx, { email: input.buyer.email, ipHash });

      const productIds = [...new Set(input.lines.map((line) => line.productId))];
      const rows = await tx
        .select({ product: products, category: categories })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(
          and(
            inArray(products.id, productIds),
            eq(products.isActive, true),
            eq(categories.isActive, true),
          ),
        );

      if (rows.length !== productIds.length) throw new UnavailableProductError();

      const variantRows = await tx
        .select()
        .from(productVariants)
        .where(and(inArray(productVariants.productId, productIds), eq(productVariants.isActive, true)));
      const variantsByProduct = new Map<string, typeof variantRows>();
      for (const variant of variantRows) {
        const list = variantsByProduct.get(variant.productId) ?? [];
        list.push(variant);
        variantsByProduct.set(variant.productId, list);
      }

      const productById = new Map(rows.map((row) => [row.product.id, row]));
      const id = ulid();
      const createdAt = new Date();
      const number = `#AR-${createdAt.getFullYear()}-${id}`;
      const lines = input.lines.map(({ productId, variantId, qty }) => {
        const row = productById.get(productId);
        if (!row) throw new UnavailableProductError();
        const variants = variantsByProduct.get(productId) ?? [];
        const variant = variantId ? variants.find((item) => item.id === variantId) : undefined;
        if ((variants.length > 0 && !variant) || (variantId && !variant)) throw new UnavailableProductError();
        const unitPriceCents = variant?.priceCents ?? row.product.priceCents;
        if (unitPriceCents <= 0) throw new UnavailableProductError();
        const range = orderQuantityRange(variant ? variant.stock : row.product.stock, row.product.availability, row.product.minOrderQuantity);
        const lineName = variant ? `${row.product.name} · ${variant.name}` : row.product.name;
        if (!range.purchasable || range.max === 0) throw new UnavailableProductError();
        if (qty > range.max) {
          throw new QuantityOutOfRangeError(`Solo hay ${range.max} disponible${range.max === 1 ? "" : "s"} de ${lineName}. Ajusta la cantidad en tu carrito.`);
        }
        if (qty < range.min) {
          throw new QuantityOutOfRangeError(`El pedido mínimo de ${lineName} es ${range.min}. Ajusta la cantidad en tu carrito.`);
        }
        return {
          id: ulid(),
          product: row.product,
          category: row.category,
          variant,
          qty,
          unitPriceCents,
          lineTotalCents: unitPriceCents * qty,
        };
      });
      const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
      let discountCents = 0;
      let appliedCoupon: string | null = null;
      const couponCode = input.couponCode.trim().toUpperCase();
      if (couponCode) {
        const [coupon] = await tx
          .select()
          .from(coupons)
          .where(sql`upper(${coupons.code}) = ${couponCode}`)
          .for("update")
          .limit(1);
        if (!coupon || !coupon.active || (coupon.expiresAt && coupon.expiresAt.getTime() < createdAt.getTime())) {
          throw new CouponError("El cupón no está disponible.");
        }
        if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
          throw new CouponError("El cupón ya alcanzó su límite de usos.");
        }
        discountCents = couponDiscountCents(subtotalCents, {
          kind: coupon.kind === "fixed" ? "fixed" : "percent",
          value: coupon.value,
          minSubtotalCents: coupon.minSubtotalCents,
        });
        if (discountCents === 0) throw new CouponError("El cupón no aplica a este subtotal.");
        await tx.update(coupons).set({ usedCount: coupon.usedCount + 1 }).where(eq(coupons.id, coupon.id));
        appliedCoupon = coupon.code;
      }
      const shippingCents = 0;
      const totalCents = subtotalCents - discountCents + shippingCents;
      if (totalCents <= 0) throw new CouponError("El total del pedido debe ser mayor que cero.");
      const tax = splitInclusiveIgv(totalCents);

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
        subtotalCents,
        discountCents,
        couponCode: appliedCoupon,
        shippingCents,
        taxBaseCents: tax.baseCents,
        igvCents: tax.igvCents,
        totalCents,
        createdAt,
      });

      if (userId) {
        const [preference] = await tx
          .select({ prefs: userPrefs.prefs })
          .from(userPrefs)
          .where(eq(userPrefs.userId, userId))
          .limit(1);
        const notificationPrefs = preference?.prefs as Record<string, boolean> | undefined;
        if (notificationPrefs?.estado !== false) {
          await tx.insert(userNotifications).values({
            id: ulid(),
            userId,
            orderId: id,
            title: "Pedido recibido",
            text: `Recibimos tu solicitud ${number}. Confirmaremos la disponibilidad con el proveedor antes de habilitar el pago.`,
            type: "pedidos",
          });
        }
      }

      await tx.insert(orderItems).values(
        lines.map((line) => ({
          id: line.id,
          orderId: id,
          productId: line.product.id,
          productName: line.product.name,
          productSlug: line.product.slug,
          productDescription: line.product.description,
          categorySlug: line.category.slug,
          categoryName: line.category.name,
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
        })),
      );

      return {
        id,
        accessToken,
        number,
        date: formatOrderDate(createdAt),
        lines: lines.map((line) => {
          return {
            id: line.variant ? `${line.product.id}::${line.variant.id}` : line.product.id,
            qty: line.qty,
            lineTotal: solesFromCents(line.lineTotalCents),
            product: {
              id: line.product.id,
              name: line.variant ? `${line.product.name} · ${line.variant.name}` : line.product.name,
              description: line.product.description,
              category: line.category.slug,
              categoryLabel: line.category.name,
              price: formatPEN(solesFromCents(line.unitPriceCents)),
              priceValue: solesFromCents(line.unitPriceCents),
              unit: line.product.unit ?? undefined,
              availability: line.product.availability,
              availabilityLabel:
                line.product.availability === "disponible"
                  ? "Disponible"
                  : "Bajo pedido",
              type: line.product.type,
              imageSrc: line.product.imageSrc,
              href: `/catalogo/${line.product.slug}`,
            },
          };
        }),
        subtotal: solesFromCents(subtotalCents),
        discount: solesFromCents(discountCents),
        shippingCost: solesFromCents(shippingCents),
        taxBase: solesFromCents(tax.baseCents),
        igv: solesFromCents(tax.igvCents),
        total: solesFromCents(totalCents),
        amountCents: totalCents,
        buyer: input.buyer,
        shipping: input.shipping,
        payment: input.payment,
        paymentReference: input.paymentReference || null,
        paymentStatus: "pendiente" as const,
        status: "pendiente" as const,
      };
    });

    after(async () => {
      await notifyAdminNewOrder({
        id: order.id,
        number: order.number,
        date: order.date,
        buyer: order.buyer,
        shipping: order.shipping,
        payment: order.payment,
        paymentReference: order.paymentReference,
        lines: order.lines.map((line) => ({
          name: line.product.name,
          categoryLabel: line.product.categoryLabel,
          quantity: line.qty,
          lineTotal: line.lineTotal,
        })),
        subtotal: order.subtotal,
        discount: order.discount,
        shippingCost: order.shippingCost,
        igv: order.igv,
        total: order.total,
      });
      await sendOrderReceivedEmail({
        number: order.number,
        buyerName: order.buyer.name,
        buyerEmail: order.buyer.email,
        totalCents: order.amountCents,
        paymentStatus: order.paymentStatus,
        accessPath: `/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`,
      });
    });
    return Response.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutRateLimitError) {
      return Response.json(
        { error: error.message },
        { status: 429, headers: { "Retry-After": "900" } },
      );
    }
    if (error instanceof UnavailableProductError) {
      return Response.json(
        {
          error:
            "Uno o más artículos ya no están disponibles. Actualiza tu carrito.",
        },
        { status: 409 },
      );
    }
    if (error instanceof QuantityOutOfRangeError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof CouponError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
