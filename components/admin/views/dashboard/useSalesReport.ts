"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { SalesPeriod, SalesReport } from "@/lib/admin/sales-types";
import { api, readApiError } from "@/lib/http";

export const EMPTY_REPORT: SalesReport = {
  dateLabel: "",
  revenue: 0,
  collectedRevenue: null,
  paidCount: 0,
  cancelled: 0,
  averageTicket: 0,
  margin: 0,
  marginRate: null,
  uncostedOrders: 0,
  salesByPeriod: [],
  salesByCategory: [],
  paymentMethods: [],
  productSales: [],
  categories: [],
  mapPoints: [],
};

/** Reporte de ventas del periodo/categoría elegidos; avisa con toast si falla. */
export function useSalesReport(period: SalesPeriod, category: string): { report: SalesReport; loading: boolean } {
  const [report, setReport] = useState<SalesReport>(EMPTY_REPORT);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get("admin/stats", { searchParams: { period, category } })
      .json<SalesReport>()
      .then((nextReport) => {
        if (active) setReport(nextReport);
      })
      .catch(async (error: unknown) => {
        if (active) toast.error(await readApiError(error, "No se pudieron cargar las estadísticas"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period, category]);

  return { report, loading };
}
