"use client";

import { useEffect } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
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

/** Consulta del reporte de ventas; compartida entre Estadísticas y el dashboard (misma caché). */
export function salesReportQuery(period: SalesPeriod, category: string) {
  return {
    queryKey: ["admin", "stats", period, category],
    queryFn: () => api.get("admin/stats", { searchParams: { period, category } }).json<SalesReport>(),
  };
}

/** Reporte de ventas del periodo/categoría elegidos; avisa con toast si falla. */
export function useSalesReport(period: SalesPeriod, category: string): { report: SalesReport; loading: boolean } {
  const { data, isFetching, error } = useQuery({
    ...salesReportQuery(period, category),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!error) return;
    void readApiError(error, "No se pudieron cargar las estadísticas").then((message) => toast.error(message));
  }, [error]);

  return { report: data ?? EMPTY_REPORT, loading: isFetching };
}
