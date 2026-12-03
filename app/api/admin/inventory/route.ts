import { getSiteStaffSession, requireSiteStaff } from "@/lib/admin/server-auth";
import { jsonNoStore } from "@/lib/admin/http";
import { inventoryErrorResponse, registerInventoryMovement } from "@/lib/admin/inventory/movements";
import { loadInventory, saveMinStock } from "@/lib/admin/inventory/queries";
import { movementInput, thresholdInput } from "@/lib/admin/inventory/schemas";

const ACCESS = { module: "inventory" } as const;

export async function GET() {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;

  return Response.json(await loadInventory());
}

export async function PATCH(request: Request) {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;

  const parsed = thresholdInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "El mínimo de stock debe ser un entero entre 0 y 100000." }, { status: 400 });
  }

  return jsonNoStore(await saveMinStock(parsed.data.minStock));
}

export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession(ACCESS);
  if (error) return error;

  const parsed = movementInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos de movimiento inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;
  if (input.type !== "ajuste" && input.quantity < 1) {
    return Response.json({ error: "La cantidad de entradas y salidas debe ser positiva." }, { status: 400 });
  }

  try {
    const result = await registerInventoryMovement(input, session.user.name || session.user.email);
    return Response.json(result, { status: 201 });
  } catch (cause) {
    const response = inventoryErrorResponse(cause);
    if (response) return response;
    throw cause;
  }
}
