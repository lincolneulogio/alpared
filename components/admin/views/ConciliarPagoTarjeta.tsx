"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { api, readApiError } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";

export function ConciliarPagoTarjeta({ orderId }: { orderId: string }) {
  const { role } = useSessionStore();
  const queryClient = useQueryClient();
  const [chargeId, setChargeId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (role !== "SUPERADMIN") return <p className="text-xs">Un superadministrador debe conciliar este cobro.</p>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      await api.post(`admin/orders/${encodeURIComponent(orderId)}/reconcile-card`, { json: { chargeId }, timeout: 30000 });
      setMessage("Cargo verificado y pago confirmado.");
      await queryClient.invalidateQueries({ queryKey: ["account"] });
    } catch (cause) {
      setMessage(await readApiError(cause, "No se pudo conciliar el cargo."));
    } finally { setBusy(false); }
  }

  return (
    <form noValidate onSubmit={submit} className="mt-2 space-y-2 rounded-lg border border-amber-300 p-3 text-xs">
      <p>Busca el cargo en CulqiPanel usando el código del pedido en la metadata. Solo se aceptan cargos exitosos, sin reembolso y por el total exacto.</p>
      <label className="block font-bold">ID del cargo Culqi
        <input value={chargeId} onChange={(event) => setChargeId(event.target.value)} maxLength={80}
          placeholder="chr_live_..." className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" />
      </label>
      <button disabled={busy || !chargeId.trim()} className="rounded bg-primary px-3 py-2 font-bold text-white disabled:opacity-50">
        {busy ? "Verificando…" : "Verificar cargo y conciliar"}
      </button>
      <p>Si no encuentras un cargo, no habilites otro intento hasta resolverlo con Culqi.</p>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}
