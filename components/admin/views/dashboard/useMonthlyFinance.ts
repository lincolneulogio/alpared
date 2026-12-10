"use client";

import { useQuery } from "@tanstack/react-query";
import { limaMonth } from "../finance/types";
import { financeQuery } from "../finance/useFinanceReport";

/** Estado de resultados del mes en curso (misma caché que la vista de Finanzas). */
export function useMonthlyFinance(enabled: boolean) {
  const { data, isLoading, isError } = useQuery({ ...financeQuery(limaMonth()), enabled });
  return { statement: data?.statement ?? null, loading: enabled && isLoading, error: isError };
}

export type MonthlyFinance = ReturnType<typeof useMonthlyFinance>;
