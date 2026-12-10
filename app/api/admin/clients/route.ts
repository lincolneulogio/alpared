import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { userAddresses } from "@/lib/db/schema/account";
import { session, user } from "@/lib/db/schema/auth";
import { orders } from "@/lib/db/schema/orders";
import { invalidInput } from "@/lib/validations/errors";

const statusInput = z.object({
  id: z.string().trim().min(1),
  isActive: z.boolean(),
}).strict();

const READ_ACCESS = { permission: ["clients.view", "clients.update"] } as const;

export async function GET() {
  const error = await requireSiteStaff(READ_ACCESS);
  if (error) return error;

  const customers = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phoneNumber,
      isActive: user.isActive,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.role, "CUSTOMER"))
    .orderBy(desc(user.createdAt));

  if (customers.length === 0) {
    return Response.json([], { headers: { "Cache-Control": "no-store" } });
  }

  const customerIds = customers.map((customer) => customer.id);
  const customerEmails = customers.map((customer) => customer.email.toLowerCase());
  const [addresses, customerOrders] = await Promise.all([
    db
      .select({
        userId: userAddresses.userId,
        department: userAddresses.department,
        province: userAddresses.province,
        district: userAddresses.district,
        principal: userAddresses.principal,
        updatedAt: userAddresses.updatedAt,
      })
      .from(userAddresses)
      .where(inArray(userAddresses.userId, customerIds))
      .orderBy(desc(userAddresses.principal), desc(userAddresses.updatedAt)),
    db
      .select({
        id: orders.id,
        userId: orders.userId,
        buyerEmail: orders.buyerEmail,
        number: orders.number,
        createdAt: orders.createdAt,
        totalCents: orders.totalCents,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        shippingDistrict: orders.shippingDistrict,
        shippingProvince: orders.shippingProvince,
      })
      .from(orders)
      .where(or(
        inArray(orders.userId, customerIds),
        and(
          isNull(orders.userId),
          inArray(sql`lower(${orders.buyerEmail})`, customerEmails),
        ),
      ))
      .orderBy(desc(orders.createdAt)),
  ]);

  const addressesByCustomer = new Map<string, typeof addresses>();
  for (const address of addresses) {
    const customerAddresses = addressesByCustomer.get(address.userId) ?? [];
    customerAddresses.push(address);
    addressesByCustomer.set(address.userId, customerAddresses);
  }

  const emailToCustomer = new Map(customers.map((customer) => [customer.email.toLowerCase(), customer.id]));
  const ordersByCustomer = new Map<string, typeof customerOrders>();
  for (const order of customerOrders) {
    const customerId = order.userId ?? emailToCustomer.get(order.buyerEmail.toLowerCase());
    if (!customerId) continue;
    const customerHistory = ordersByCustomer.get(customerId) ?? [];
    customerHistory.push(order);
    ordersByCustomer.set(customerId, customerHistory);
  }

  const result = customers.map((customer) => {
    const customerAddresses = addressesByCustomer.get(customer.id) ?? [];
    const history = ordersByCustomer.get(customer.id) ?? [];
    const paidHistory = history.filter(
      (order) => order.paymentStatus === "confirmado" && order.status !== "cancelado",
    );
    const preferredAddress = customerAddresses[0];
    const latestOrder = history[0];

    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      isActive: customer.isActive,
      since: customer.createdAt.toLocaleDateString("es-PE", { month: "short", year: "numeric" }),
      city: preferredAddress
        ? [preferredAddress.district, preferredAddress.province].filter(Boolean).join(", ")
        : latestOrder
          ? [latestOrder.shippingDistrict, latestOrder.shippingProvince].filter(Boolean).join(", ")
          : "Sin dirección registrada",
      addressCount: customerAddresses.length,
      orders: paidHistory.length,
      total: paidHistory.reduce((sum, order) => sum + order.totalCents, 0) / 100,
      history: paidHistory.slice(0, 3).map((order) => ({
        id: order.id,
        number: order.number,
        dateLabel: order.createdAt.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        total: order.totalCents / 100,
      })),
    };
  });

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff({ permission: "clients.update" });
  if (error) return error;

  const parsed = statusInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

  const updated = await db.transaction(async (tx) => {
    const [customer] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, parsed.data.id), eq(user.role, "CUSTOMER")))
      .limit(1);
    if (!customer) return null;

    const [result] = await tx
      .update(user)
      .set({ isActive: parsed.data.isActive })
      .where(eq(user.id, customer.id))
      .returning({ id: user.id, isActive: user.isActive });

    if (!parsed.data.isActive) {
      await tx.delete(session).where(eq(session.userId, customer.id));
    }

    return result ?? null;
  });

  if (!updated) return Response.json({ error: "Cliente no encontrado" }, { status: 404 });
  return Response.json(updated);
}
