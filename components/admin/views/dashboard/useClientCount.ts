"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/http";

/** Cantidad de clientes registrados; solo consulta si `enabled`. count es null mientras carga o si falló. */
export function useClientCount(enabled: boolean): { count: number | null; error: boolean } {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setCount(null);
    setError(false);
    if (!enabled) return;

    let active = true;
    api.get("admin/clients").json<{ id: string }[]>()
      .then((clients) => {
        if (active) setCount(clients.length);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return { count, error };
}
