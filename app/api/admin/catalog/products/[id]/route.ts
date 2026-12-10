import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";


export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireSiteStaff({ permission: ["catalog.products.view", "catalog.products.update", "catalog.products.delete"] });
  if (authError) return authError;

  const { id } = await params;
  const [row] = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.id, id))
    .limit(1);

  if (!row) return NextResponse.json({ error: "Artículo no encontrado" }, { status: 404 });

  return NextResponse.json({
    ...row.product,
    categoryName: row.category.name,
    categorySlug: row.category.slug,
  });
}
