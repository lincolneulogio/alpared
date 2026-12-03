"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage, jsonInit, noStore, requestJson } from "@/lib/admin/client-request";
import type { CategoryInput, CategoryRow } from "./types";

const ENDPOINT = "/api/admin/catalog/categories";

export function useCategories() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    const fallback = "No se pudieron cargar las categorías";
    try {
      setCategories(await requestJson<CategoryRow[]>(ENDPOINT, noStore, fallback));
      setError("");
    } catch (cause) {
      setError(errorMessage(cause, fallback));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function mutate(init: RequestInit, fallback: string, onDone?: () => void): Promise<void> {
    setBusy(true);
    setError("");
    try {
      await requestJson<unknown>(ENDPOINT, init, fallback);
      onDone?.();
      await load();
    } catch (cause) {
      setError(errorMessage(cause, fallback));
    } finally {
      setBusy(false);
    }
  }

  return {
    categories,
    loading,
    busy,
    error,
    setError,
    save: (input: CategoryInput, isNew: boolean, onDone: () => void) =>
      mutate(jsonInit(isNew ? "POST" : "PATCH", input), "No se pudo guardar la categoría", onDone),
    toggle: (category: CategoryRow) =>
      mutate(
        jsonInit("PATCH", { id: category.id, isActive: !category.isActive }),
        "No se pudo actualizar la categoría",
      ),
    remove: (category: CategoryRow, onDone: () => void) =>
      mutate(jsonInit("DELETE", { id: category.id }), "No se pudo eliminar la categoría", onDone),
  };
}
