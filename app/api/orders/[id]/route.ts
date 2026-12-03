import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { solesFromCents } from "@/lib/currency";

const privateHeaders = { "Cache-Control": "no-store" };

function matchesConfirmationToken(token: string | null, storedHash: string | null) {
  if (!token || !storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;

  const candidate = createHash("sha256").update(token).digest();
  const expected = Buffer.from(storedHash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function formatOrderDate(date: Date) {
  return date.toLocaleString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) {
    return Response.json({ error: "Pedido no encontrado" }, { status: 404, headers: privateHeaders });
  }

  const bearer = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
  const tokenAuthorized = matchesConfirmationToken(bearer, order.confirmationTokenHash);
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const ownerAuthorized = Boolean(session?.user?.id && session.user.id === order.userId);
  if ((!ownerAuthorized && order.sourcingStatus !== null) || (!tokenAuthorized && !ownerAuthorized)) {
    return Response.json({ error: "Pedido no encontrado" }, { status: 404, headers: privateHeaders });
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return Response.json({
    id: order.id,
    number: order.number,
    date: formatOrderDate(order.createdAt),
    lines: items.map((item) => ({
      product: {
        id: item.productId,
        name: item.productName,
        description: item.productDescription,
        imageSrc: item.imageSrc,
        unit: item.unit,
      },
      qty: item.quantity,
      lineTotal: solesFromCents(item.lineTotalCents),
    })),
    subtotal: solesFromCents(order.subtotalCents),
    shippingCost: solesFromCents(order.shippingCents),
    total: solesFromCents(order.totalCents),
    buyer: {
      name: order.buyerName,
      phone: order.buyerPhone,
    },
    shipping: {
      department: order.shippingDepartment,
      province: order.shippingProvince,
      district: order.shippingDistrict,
      address: order.shippingAddress,
      method: order.shippingMethod,
    },
    payment: order.paymentMethod,
    paymentReference: order.paymentReference,
    paymentStatus: order.paymentStatus,
    sourcingStatus: order.sourcingStatus,
    status: order.status,
  }, { headers: privateHeaders });
}
