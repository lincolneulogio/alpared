"use client";

import { useQuery } from "@tanstack/react-query";
import type { SalesReport } from "@/lib/admin/sales-types";
import { salesReportQuery } from "./useSalesReport";

export interface YearlyState {
  report: SalesReport | null;
  loading: boolean;
  error: boolean;
}

/** Reporte de ventas del año en curso (todas las categorías); solo si `enabled`. */
export function useYearlyReport(enabled: boolean): YearlyState {
  const { data, isLoading, isError } = useQuery({ ...salesReportQuery("Año", "Todas"), enabled });
  return {
    report: enabled ? data ?? null : null,
    loading: enabled && isLoading,
    error: enabled && isError,
  };
}
