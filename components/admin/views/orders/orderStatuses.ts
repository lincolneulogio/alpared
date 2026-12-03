import type { AccountOrder } from "@/lib/store/account-store";

export type OrderStatusValue = AccountOrder["status"];

export const ORDER_STATUSES: OrderStatusValue[] = [
  "pendiente",
  "confirmado",
  "preparando",
  "en-camino",
  "entregado",
  "cancelado",
];
