import { ulid } from "ulid";

import { user } from "@/lib/db/schema/auth";
import { categories, products } from "@/lib/db/schema/catalog";
import type { db as appDb } from "@/lib/db";

type Db = typeof appDb;

/** Cliente y un artículo bajo pedido activo, listos para pedir. */
export async function seedCatalog(db: Db, overrides: Partial<typeof products.$inferInsert> = {}) {
  const userId = ulid();
  const email = `cliente-${userId.toLowerCase()}@example.com`;
  await db.insert(user).values({
    id: userId,
    name: "Cliente Prueba",
    email,
    emailVerified: true,
    role: "CUSTOMER",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const categoryId = ulid();
  await db.insert(categories).values({ id: categoryId, slug: `ovinos-${categoryId.toLowerCase()}`, name: "Ovinos", isActive: true });
  const productId = ulid();
  await db.insert(products).values({
    id: productId,
    categoryId,
    slug: `ovino-${productId.toLowerCase()}`,
    name: "Ovino Corriedale",
    description: "Reproductor de prueba",
    imageSrc: "/images/test.jpg",
    priceCents: 50_000,
    availability: "bajo-pedido",
    type: "animal-vivo",
    stock: 0,
    minOrderQuantity: 1,
    isActive: true,
    ...overrides,
  });
  return { userId, email, productId, categoryId };
}

/** Miembro del equipo que firma los cambios (la auditoría exige un usuario real). */
/** Personal activo; por defecto con la verificación en dos pasos ya activada, como exige el panel. */
export async function seedStaff(
  db: Db,
  { twoFactorEnabled = true }: { twoFactorEnabled?: boolean } = {},
): Promise<{ id: string; name: string }> {
  const id = ulid();
  const name = "Equipo AlpaRed";
  await db.insert(user).values({
    id,
    name,
    email: `staff-${id.toLowerCase()}@example.com`,
    emailVerified: true,
    role: "ADMIN",
    twoFactorEnabled,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return { id, name };
}
