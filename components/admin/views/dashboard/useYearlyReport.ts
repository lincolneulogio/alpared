"use client";

import { useEffect, useState } from "react";
import type { SalesReport } from "@/lib/admin/sales-types";
import { api } from "@/lib/http";

export interface YearlyState {
  report: SalesReport | null;
  loading: boolean;
  error: boolean;
}

/** Reporte de ventas del año en curso (todas las categorías); solo si `enabled`. */
export function useYearlyReport(enabled: boolean): YearlyState {
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setReport(null);
      setError(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(false);
    api.get("admin/stats", { searchParams: { period: "Año", category: "Todas" } })
      .json<SalesReport>()
      .then((nextReport) => {
        if (active) setReport(nextReport);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return { report, loading, error };
}
