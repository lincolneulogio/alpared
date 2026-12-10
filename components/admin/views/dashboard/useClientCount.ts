"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/http";

/** Cantidad de clientes registrados; solo consulta si `enabled`. count es null mientras carga o si falló. */
export function useClientCount(enabled: boolean): { count: number | null; error: boolean } {
  const { data, isError } = useQuery({
    queryKey: ["admin", "clients", "count"],
    queryFn: async () => (await api.get("admin/clients/count").json<{ count: number }>()).count,
    enabled,
  });
  return { count: enabled ? data ?? null : null, error: enabled && isError };
}
