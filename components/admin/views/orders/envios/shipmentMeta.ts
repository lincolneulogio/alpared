import type { AccountOrder, ShipmentStatus } from "@/lib/store/account-store";

export interface ShipmentDraft {
  carrier: string;
  tracking: string;
  state: ShipmentStatus;
}

export type StatusFilter = "todos" | ShipmentStatus;
export type MethodFilter = "todos" | "nacional" | "recojo";

export const SHIPMENT_STATUSES: ShipmentStatus[] = ["pendiente", "preparando", "en-ruta", "entregado", "incidencia"];

export const STATUS_META: Record<ShipmentStatus, { label: string; pill: string }> = {
  pendiente: { label: "Pendiente", pill: "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300" },
  preparando: { label: "Preparando", pill: "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300" },
  "en-ruta": { label: "En ruta", pill: "bg-[#1a7f4b]/10 text-[#14663c] dark:bg-green-400/10 dark:text-green-300" },
  entregado: { label: "Entregado", pill: "bg-emerald-500/10 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200" },
  incidencia: { label: "Incidencia", pill: "bg-red-50 text-red-600 dark:bg-red-400/10 dark:text-red-300" },
};

export const STATUS_FILTER_LABEL: Record<StatusFilter, string> = {
  todos: "Todos los estados",
  ...Object.fromEntries(SHIPMENT_STATUSES.map((status) => [status, STATUS_META[status].label])),
} as Record<StatusFilter, string>;

export const METHOD_FILTER_LABEL: Record<MethodFilter, string> = {
  todos: "Todos los métodos",
  nacional: "Envío nacional",
  recojo: "Recojo coordinado",
};

export function draftFor(order: AccountOrder, form: Record<string, ShipmentDraft>): ShipmentDraft {
  return form[order.id] ?? {
    carrier: order.shipmentCarrier ?? "",
    tracking: order.shipmentTracking ?? "",
    state: order.shipmentStatus,
  };
}

export function isDirty(order: AccountOrder, draft: ShipmentDraft): boolean {
  return draft.carrier !== (order.shipmentCarrier ?? "")
    || draft.tracking !== (order.shipmentTracking ?? "")
    || draft.state !== order.shipmentStatus;
}

export function destinationOf(order: AccountOrder): string {
  return [order.shippingDistrict, order.shippingProvince, order.shippingDepartment].filter(Boolean).join(", ");
}
