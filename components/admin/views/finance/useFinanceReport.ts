"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import type { FinanceSettings } from "@/lib/finance/settings";
import { api } from "@/lib/http";
import type { FinanceResponse } from "./types";

/** Consulta del reporte financiero de un mes; compartida con el dashboard (misma caché). */
export function financeQuery(month: string) {
  return {
    queryKey: ["admin", "finance", month],
    queryFn: () => api.get("admin/finance", { searchParams: { month }, cache: "no-store" }).json<FinanceResponse>(),
  };
}

export function useFinanceReport(month: string) {
  const queryClient = useQueryClient();
  const query = useQuery(financeQuery(month));
  const save = useMutation({
    mutationFn: (payload: { finance: FinanceSettings; wholesale: WholesalePolicy }) =>
      api.put("admin/finance", { json: payload }).json<{ ok: true }>(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "finance"] }),
  });
  return { ...query, save };
}
