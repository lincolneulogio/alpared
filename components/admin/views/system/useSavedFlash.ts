import { useCallback, useEffect, useRef, useState } from "react";

/** Estado "guardado" temporal: `flash()` lo activa y se apaga solo tras `durationMs`. */
export function useSavedFlash(durationMs = 2500): { saved: boolean; flash: () => void } {
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = useCallback(() => {
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), durationMs);
  }, [durationMs]);

  return { saved, flash };
}
