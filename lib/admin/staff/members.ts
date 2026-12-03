import { eq } from "drizzle-orm";

import { recordAudit, type AuditActor } from "@/lib/admin/audit";
import { db } from "@/lib/db";
import { session, user } from "@/lib/db/schema/auth";
import type { UpdateInput } from "@/lib/admin/staff/schemas";

type UpdatedMember = { id: string; role: typeof user.$inferSelect.role; active: boolean };

export type UpdateMemberResult =
  | { status: 200; user: UpdatedMember | undefined }
  | { status: 400 | 403 | 404; error: string };

export async function updateStaffMember(actor: AuditActor, input: UpdateInput): Promise<UpdateMemberResult> {
  return db.transaction(async (tx): Promise<UpdateMemberResult> => {
    const [target] = await tx
      .select({ id: user.id, name: user.name, role: user.role, isActive: user.isActive })
      .from(user)
      .where(eq(user.id, input.id))
      .for("update")
      .limit(1);
    if (!target) return { status: 404, error: "Usuario no encontrado" };
    if (target.role === "SUPERADMIN") {
      return { status: 403, error: "El acceso de SUPERADMIN no se puede modificar desde esta pantalla" };
    }
    if (actor.id === target.id && (input.isActive === false || input.role === "CUSTOMER")) {
      return { status: 400, error: "No puedes retirar tu propio acceso de personal" };
    }

    const roleChanged = input.role !== undefined && input.role !== target.role;
    const activeChanged = input.isActive !== undefined && input.isActive !== target.isActive;
    const [updated] = await tx
      .update(user)
      .set({
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      })
      .where(eq(user.id, target.id))
      .returning({ id: user.id, role: user.role, active: user.isActive });

    if (roleChanged || input.isActive === false) {
      await tx.delete(session).where(eq(session.userId, target.id));
    }
    const actions = [
      roleChanged ? `Cambió el rol de ${target.name} a ${input.role}` : "",
      activeChanged ? `${input.isActive ? "Activó" : "Retiró"} el acceso de ${target.name}` : "",
    ].filter(Boolean);
    if (actions.length > 0) await recordAudit(tx, actor, actions.join("; "), "Personal");
    return { status: 200, user: updated };
  });
}
