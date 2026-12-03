import { getSiteStaffSession, requireSiteStaff } from "@/lib/admin/server-auth";
import { jsonNoStore } from "@/lib/admin/http";
import { patchInput } from "@/lib/admin/site/schemas";
import {
  areFeaturedProductsPublished,
  FEATURED_NOT_PUBLISHED_ERROR,
  requirementForPatch,
  saveSitePatch,
} from "@/lib/admin/site/update";
import { getSiteSnapshot } from "@/lib/site/queries";

export async function GET() {
  const { role, error } = await getSiteStaffSession({ module: ["site", "orders"] });
  if (error) return error;
  const snapshot = await getSiteSnapshot();
  const response = role === "SUPERADMIN" ? snapshot : {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      notificationEmail: "",
      mailAlerts: { orders: false, payments: false, stock: false },
    },
  };
  return jsonNoStore(response);
}

export async function PATCH(request: Request) {
  // Primero se verifica que sea personal activo; el permiso concreto depende del tipo de cambio.
  const staffError = await requireSiteStaff();
  if (staffError) return staffError;
  const parsed = patchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const error = await requireSiteStaff(requirementForPatch(parsed.data));
  if (error) return error;

  const current = await getSiteSnapshot();
  if (parsed.data.kind === "content" && !(await areFeaturedProductsPublished(parsed.data.content.featuredIds))) {
    return Response.json({ error: FEATURED_NOT_PUBLISHED_ERROR }, { status: 400 });
  }

  await saveSitePatch(parsed.data, current);
  return jsonNoStore(await getSiteSnapshot());
}
