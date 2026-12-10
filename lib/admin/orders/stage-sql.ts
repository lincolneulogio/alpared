import { sql, type SQL } from "drizzle-orm";

import { orderItems, orders } from "@/lib/db/schema/orders";
import type { PipelineStage } from "@/lib/orders/pipeline";

/**
 * Traducción a SQL de `pipelineStage` (lib/orders/pipeline.ts), para filtrar y
 * contar por etapa sin cargar los pedidos. Debe mantenerse en paralelo con la
 * función pura; `list.integration.test.ts` compara ambas en cada rama.
 */

const someLineUnpurchased = sql`exists (select 1 from ${orderItems} where ${orderItems.orderId} = ${orders.id} and ${orderItems.supplierPurchasedAt} is null)`;
const someLineBalanceUnpaid = sql`exists (select 1 from ${orderItems} where ${orderItems.orderId} = ${orders.id} and ${orderItems.supplierBalancePaidAt} is null)`;

export const pipelineStageSql: SQL<PipelineStage> = sql<PipelineStage>`(case
  when ${orders.status} = 'cancelado' then 'cancelado'
  when ${orders.sourcingStatus} = 'pendiente' then 'por-confirmar'
  when ${orders.paymentStatus} is distinct from 'confirmado' then
    case when coalesce(${orders.paymentReference}, '') <> '' or coalesce(${orders.cardAttemptStatus}, '') <> ''
      then 'adelanto-por-verificar' else 'adelanto-pendiente' end
  when ${orders.sourcingStatus} is null then
    case when ${orders.status} = 'entregado' then 'cerrado' else 'preparacion' end
  when ${someLineUnpurchased} then 'anticipo-productor'
  when ${orders.depositCents} is not null and ${orders.balanceStatus} is distinct from 'confirmado' then
    case when ${orders.status} in ('en-camino', 'entregado') then 'en-transporte' else 'preparacion' end
  when ${orders.depositCents} is not null and ${someLineBalanceUnpaid} then 'saldo-productor'
  when ${orders.status} = 'entregado' then 'cerrado'
  else 'en-transporte'
end)`;
