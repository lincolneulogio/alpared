import { getSiteStaffSession, readStaffPermissionAccess, requireSiteStaff } from "@/lib/admin/server-auth";
import { jsonNoStore } from "@/lib/admin/http";
import { patchInput } from "@/lib/admin/site/schemas";
import {
  areFeaturedProductsPublished,
  FEATURED_NOT_PUBLISHED_ERROR,
  requirementForPatch,
  saveSitePatch,
} from "@/lib/admin/site/update";
import { getSiteSnapshot } from "@/lib/site/queries";
import { invalidInput } from "@/lib/validations/errors";

async function visibleSnapshot(role: "ADMIN" | "SUPERADMIN", snapshot: Awaited<ReturnType<typeof getSiteSnapshot>>) {
  if (role === "SUPERADMIN") return snapshot;
  const permissions = await readStaffPermissionAccess();
  const canContent = permissions["site.content.view"] || permissions["site.content.update"];
  const canShipping = permissions["shipping.view"] || permissions["shipping.update"];
  return {
    content: canContent ? snapshot.content : null,
    settings: canShipping ? { shippingZones: snapshot.settings.shippingZones } : null,
  };
}

export async function GET() {
  const { role, error } = await getSiteStaffSession({ permission: ["site.content.view", "site.content.update", "shipping.view", "shipping.update"] });
  if (error) return error;
  const snapshot = await getSiteSnapshot();
  return jsonNoStore(await visibleSnapshot(role, snapshot));
}

export async function PATCH(request: Request) {
  // Primero se verifica que sea personal activo; el permiso concreto depende del tipo de cambio.
  const { error: staffError } = await getSiteStaffSession();
  if (staffError) return staffError;
  const parsed = patchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const access = await getSiteStaffSession(requirementForPatch(parsed.data));
  if (access.error) return access.error;

  const current = await getSiteSnapshot();
  if (parsed.data.kind === "content" && !(await areFeaturedProductsPublished(parsed.data.content.featuredIds))) {
    return Response.json({ error: FEATURED_NOT_PUBLISHED_ERROR }, { status: 400 });
  }

  await saveSitePatch(parsed.data, current);
  return jsonNoStore(await visibleSnapshot(access.role, await getSiteSnapshot()));
}
