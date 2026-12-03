"use client";

import { api } from "@/lib/http";

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: "entrada" | "salida" | "ajuste";
  qty: number;
  reason: string;
  date: string;
  user: string;
}

function logAdminAction(action: string, module: string) {
  void api.post("admin/audit", { json: { action, module } }).catch((error: unknown) => {
    if (process.env.NODE_ENV === "development") {
      console.error("[admin audit] No se pudo registrar la actividad", error);
    }
  });
}

export function useAdmin() {
  return { log: logAdminAction };
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
