import type { AccountOrder } from "@/lib/store/account-store";

export type PayFilter = "todos" | AccountOrder["paymentStatus"];

export const PAY_LABEL: Record<PayFilter, string> = {
  todos: "Todos",
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  reembolso: "Reembolso",
};

export const PAY_FILTERS: PayFilter[] = ["todos", "pendiente", "confirmado", "rechazado", "reembolso"];

export const PAY_PILL: Record<AccountOrder["paymentStatus"], string> = {
  confirmado: "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-green-400/10 dark:text-green-300",
  pendiente: "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  rechazado: "bg-red-50 text-red-600 dark:bg-red-400/10 dark:text-red-300",
  reembolso: "bg-purple-500/10 text-purple-700 dark:bg-purple-400/10 dark:text-purple-300",
};
