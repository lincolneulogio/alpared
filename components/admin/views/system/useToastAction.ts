import { useCallback, useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/lib/admin/client-request";

type ToastAction = (action: () => Promise<unknown>, success: string, fallback: string) => Promise<boolean>;

/**
 * Ejecuta una acción asíncrona mostrando toast de éxito o de error.
 * Devuelve `true` si terminó bien; `busy` indica que hay una en curso.
 */
export function useToastAction(): { busy: boolean; run: ToastAction } {
  const [busy, setBusy] = useState(false);

  const run = useCallback<ToastAction>(async (action, success, fallback) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (cause) {
      toast.error(errorMessage(cause, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, run };
}
