import { z } from "zod";

import { getActiveCatalogProductsByIds } from "@/lib/catalog/queries";

const productIdsInput = z.array(z.string().trim().min(1).max(128)).max(50);

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.getAll("id");
  const parsed = productIdsInput.safeParse(ids);

  if (!parsed.success) {
    return Response.json({ error: "Identificadores de artículo inválidos." }, { status: 400 });
  }

  const products = await getActiveCatalogProductsByIds([...new Set(parsed.data)]);
  return Response.json(products, { headers: { "Cache-Control": "no-store" } });
}
