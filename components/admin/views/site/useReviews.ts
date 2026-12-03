import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, readApiError } from "@/lib/http";
import type { AdminReview } from "./reviewTypes";

type ReviewPatch = { isVisible?: boolean; reply?: string | null };

/** Carga y mutaciones de valoraciones; `busyId` es la valoración en curso. */
export function useReviews() {
  const queryClient = useQueryClient();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    try {
      setReviews(await api.get("admin/reviews").json<AdminReview[]>());
      setError("");
    } catch (cause) {
      setError(await readApiError(cause, "No se pudieron cargar las valoraciones."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function update(review: AdminReview, patch: ReviewPatch, message: string): Promise<boolean> {
    setBusyId(review.id);
    try {
      await api.patch("admin/reviews", { json: { id: review.id, ...patch } });
      toast.success(message);
      await load();
      return true;
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo guardar el cambio."));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function promote(review: AdminReview): Promise<void> {
    setBusyId(review.id);
    try {
      await api.post("admin/reviews", { json: { id: review.id } });
      await queryClient.invalidateQueries({ queryKey: ["admin", "site"] });
      toast.success("Agregado a testimonios", { description: "Puedes editarlo en Contenido web → Testimonios." });
      await load();
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo crear el testimonio."));
    } finally {
      setBusyId(null);
    }
  }

  return { reviews, loading, error, busyId, update, promote };
}
