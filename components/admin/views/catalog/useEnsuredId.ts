import { useRef } from "react";

/** Id estable: usa el existente o genera uno (se usa como resourceId de uploads). */
export function useEnsuredId(initial: string | undefined): () => string {
  const ref = useRef(initial ?? "");
  return () => {
    if (!ref.current) ref.current = crypto.randomUUID().replaceAll("-", "");
    return ref.current;
  };
}
