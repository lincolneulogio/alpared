import { ulid } from "ulid";

import type { DbTransaction } from "@/lib/orders/db-transaction";
import { auditLog } from "@/lib/db/schema/audit";

export interface AuditActor {
  id: string;
  name: string;
}

/** Registra una entrada de auditoría; acepta `db` o una transacción abierta. */
export async function recordAudit(
  executor: Pick<DbTransaction, "insert">,
  actor: AuditActor,
  action: string,
  module: string,
): Promise<void> {
  await executor.insert(auditLog).values({
    id: ulid(),
    actorId: actor.id,
    actorName: actor.name,
    action,
    module,
  });
}
