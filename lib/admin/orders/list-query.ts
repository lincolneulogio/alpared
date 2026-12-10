import { z } from "zod";

import { PIPELINE_STAGES, type PipelineStage } from "@/lib/orders/pipeline";

/**
 * Parámetros del listado paginado de pedidos del panel. Sin dependencias de
 * servidor: la UI usa los mismos tipos para construir la URL.
 */

export const ORDER_PAGE_SIZE_MAX = 100;
export const ORDER_SORT_FIELDS = ["createdAt", "number", "buyerName", "total", "status"] as const;

const STAGE_IDS = PIPELINE_STAGES.map(({ id }) => id) as [PipelineStage, ...PipelineStage[]];
/** Lista separada por comas en la URL: ?stages=a,b */
const stageList = z.string()
  .transform((value) => value.split(",").map((part) => part.trim()).filter(Boolean))
  .pipe(z.array(z.enum(STAGE_IDS)).max(STAGE_IDS.length));

export const adminOrderListQuery = z.object({
  scope: z.enum(["orders", "payments", "shipping"]).default("orders"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(ORDER_PAGE_SIZE_MAX).default(20),
  q: z.string().trim().max(120).optional(),
  status: z.enum(["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"]).optional(),
  paymentStatus: z.enum(["pendiente", "confirmado", "rechazado", "reembolso"]).optional(),
  shipmentStatus: z.enum(["pendiente", "preparando", "en-ruta", "entregado", "incidencia"]).optional(),
  shippingMethod: z.enum(["nacional", "recojo"]).optional(),
  stages: stageList.optional(),
  excludeCancelled: z.enum(["1", "true"]).transform(() => true).optional(),
  department: z.string().trim().max(80).optional(),
  province: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  sort: z.enum(ORDER_SORT_FIELDS).default("createdAt"),
  dir: z.enum(["asc", "desc"]).default("desc"),
}).strict();

export type AdminOrderListQuery = Omit<z.infer<typeof adminOrderListQuery>, "scope"> & {
  scope?: "orders" | "payments" | "shipping";
};
/** Lo que la UI envía: todo opcional, como en la URL. */
export type AdminOrderListParams = Partial<Omit<z.input<typeof adminOrderListQuery>, "stages" | "excludeCancelled">> & {
  stages?: readonly PipelineStage[];
  excludeCancelled?: boolean;
};

export interface AdminOrderPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Serializa los parámetros omitiendo vacíos, para la URL de la API y la clave de caché. */
export function toOrderSearchParams(params: AdminOrderListParams): URLSearchParams {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(","));
    } else {
      search.set(key, value === true ? "1" : String(value));
    }
  }
  return search;
}
