import { useCallback, useEffect, useState } from "react";

import type { AuditEntry } from "@/components/admin/data";
import { api } from "@/lib/http";

export function useAdminAudit(enabled = true) {
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!enabled) {
      setAudit([]);
      setLoading(false);
      setError("");
      return;
    }
    setLoading(true);
    try {
      const entries = await api.get("admin/audit").json<AuditEntry[]>();
      setAudit(entries);
      setError("");
    } catch {
      setError("No se pudo cargar el historial de auditoría.");
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => { void refresh(); }, [refresh]);

  return { audit, loading, error, refresh };
}
