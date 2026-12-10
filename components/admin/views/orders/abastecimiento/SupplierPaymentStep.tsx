"use client";

import { useState, type FormEvent } from "react";
import { useUploadThing } from "@/lib/uploadthing";

import { api, readApiError } from "@/lib/http";
import { formatPEN } from "@/lib/currency";
import { sourcingUrl, type SourcingLine } from "./types";

type Kind = "advance" | "balance";
type Method = "efectivo" | "yape" | "transferencia";

type Props = {
  orderId: string;
  line: SourcingLine;
  kind: Kind;
  amountCents: number;
  singlePayment?: boolean;
  blockedReason: string | null;
  onChanged: () => Promise<void>;
};

function paidLabel(date: string): string {
  return new Date(date).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
}

export function SupplierPaymentStep({ orderId, line, kind, amountCents, singlePayment = false, blockedReason, onChanged }: Props) {
  const advance = kind === "advance";
  const paidAt = advance ? line.supplierPurchasedAt : line.supplierBalancePaidAt;
  const preparedAt = advance ? line.supplierAdvancePreparedAt : line.supplierBalancePreparedAt;
  const savedMethod = advance ? line.supplierAdvanceMethod : line.supplierBalanceMethod;
  const savedDestination = advance ? line.supplierAdvanceDestination : line.supplierBalanceDestination;
  const savedReference = advance ? line.supplierAdvanceReference : line.supplierBalanceReference;
  const savedReceiptUrl = advance ? line.supplierAdvanceReceiptUrl : line.supplierBalanceReceiptUrl;
  const [method, setMethod] = useState<Method>(savedMethod ?? "transferencia");
  const [destination, setDestination] = useState(savedDestination ?? "");
  const [reference, setReference] = useState(savedReference ?? "");
  const [receiptKey, setReceiptKey] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingPreparation, setEditingPreparation] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const { startUpload, isUploading } = useUploadThing("supplierPaymentReceipt", {
    onClientUploadComplete: (files) => {
      const key = files.find((file) => file.customId)?.customId;
      if (key) {
        setReceiptKey(key);
        setError("");
      } else setError("La subida terminó sin devolver el comprobante. Inténtalo de nuevo.");
    },
    onUploadError: (cause) => setError(cause.message || "No se pudo subir el comprobante."),
  });

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (method !== "efectivo" && !destination.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(sourcingUrl(orderId), {
        json: { itemId: line.id, kind, action: "prepare", method, destination: destination.trim() },
      });
      setEditingPreparation(false);
      await onChanged();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo preparar el pago."));
    } finally { setBusy(false); }
  }

  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (method !== "efectivo" && !reference.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(sourcingUrl(orderId), {
        json: { itemId: line.id, kind, action: "complete", reference: reference.trim(), ...(receiptKey ? { receiptKey } : {}) },
      });
      setConfirmingPayment(false);
      await onChanged();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo confirmar el pago."));
    } finally { setBusy(false); }
  }

  async function uploadReceipt(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type) || file.size > 4 * 1024 * 1024) {
      setError("Elige una imagen JPG, PNG o WebP, o un PDF de hasta 4 MB.");
      return;
    }
    setError("");
    setReceiptKey("");
    setReceiptName(file.name);
    try {
      await startUpload([file], { resourceId: `${orderId}_${line.id}_${kind}` });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo subir el comprobante.");
    }
  }

  const label = !advance ? "Saldo al proveedor (50 %)" : singlePayment ? "Pago al proveedor" : "Anticipo al proveedor (50 %)";
  const initialForm = !preparedAt || editingPreparation;

  return (
    <section className="space-y-2 rounded-lg border border-[#eef0ec] p-3 dark:border-border" aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span><strong>{label}:</strong> {formatPEN(amountCents / 100)}</span>
        {paidAt ? <span className="font-semibold text-primary dark:text-[#a6d7b2]">Pagado el {paidLabel(paidAt)}</span>
          : preparedAt ? <span className="rounded bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Pago preparado</span>
            : <span className="text-[11px] text-[#66736a] dark:text-gray-300">Pendiente</span>}
      </div>

      {paidAt ? (
        <div className="text-[12px] text-[#66736a] dark:text-gray-300">
          <p>{savedMethod ? `Pagado mediante ${savedMethod === "transferencia" ? "transferencia bancaria" : savedMethod === "yape" ? "Yape" : "efectivo"}` : "Pago anterior; el medio no quedó registrado."}{savedReference ? ` · Operación: ${savedReference}` : ""}</p>
          {savedDestination ? <p>Destino: {savedDestination}</p> : null}
          {savedReceiptUrl ? <a href={savedReceiptUrl} target="_blank" rel="noreferrer" className="font-bold text-primary underline">Ver comprobante</a> : null}
        </div>
      ) : blockedReason ? (
        <p className="text-[12px] text-[#66736a] dark:text-gray-300">{blockedReason}</p>
      ) : initialForm ? (
        <form className="space-y-2 border-t border-[#eef0ec] pt-2 dark:border-border" onSubmit={(event) => void prepare(event)}>
          <p className="text-[12px] text-[#66736a] dark:text-gray-300">Paso 1: deja listo el medio y los datos del destinatario. Aún no se registra como pagado.</p>
          <label className="block text-[12px] font-semibold">Medio para pagar
            <select value={method} onChange={(event) => setMethod(event.target.value as Method)} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input">
              <option value="transferencia">Transferencia bancaria</option>
              <option value="yape">Yape</option>
              <option value="efectivo">Efectivo</option>
            </select>
          </label>
          {method !== "efectivo" ? (
            <label className="block text-[12px] font-semibold">{method === "yape" ? "Número Yape y titular" : "Banco, titular, cuenta o CCI"}
              <input required maxLength={200} value={destination} onChange={(event) => setDestination(event.target.value)} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" placeholder={method === "yape" ? "Celular y nombre del titular" : "Banco, cuenta/CCI y titular"} />
            </label>
          ) : <p className="rounded bg-[#f5f7f3] p-2 text-[12px] text-[#66736a] dark:bg-[#17211a] dark:text-gray-300">Anota este pago cuando entregues el efectivo al proveedor.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || (method !== "efectivo" && !destination.trim())} className="rounded bg-primary px-3 py-2 text-[12px] font-bold text-white disabled:opacity-50">{busy ? "Guardando…" : "Preparar pago"}</button>
            {editingPreparation ? <button type="button" onClick={() => setEditingPreparation(false)} className="rounded border px-3 py-2 text-[12px] font-bold">Cancelar</button> : null}
          </div>
        </form>
      ) : (
        <div className="space-y-2 border-t border-[#eef0ec] pt-2 dark:border-border">
          <div className="text-[12px] text-[#66736a] dark:text-gray-300">
            <p>Medio: <strong>{savedMethod === "transferencia" ? "Transferencia bancaria" : savedMethod === "yape" ? "Yape" : "Efectivo"}</strong></p>
            {savedDestination ? <p>Destinatario: {savedDestination}</p> : null}
            <p>Paso 2: realiza el pago por este medio; después registra la operación y confírmalo.</p>
          </div>
          {confirmingPayment ? (
            <form className="space-y-2" onSubmit={(event) => void complete(event)}>
              <label className="block text-[12px] font-semibold">{savedMethod === "efectivo" ? "Nota o constancia (opcional)" : "N.º de operación o recibo"}
                <input maxLength={120} required={savedMethod !== "efectivo"} value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" placeholder={savedMethod === "efectivo" ? "Opcional" : "Código de la transferencia o pago"} />
              </label>
              <label className="block text-[12px] font-semibold">Comprobante (opcional)
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => void uploadReceipt(event)} className="mt-1 block w-full text-[12px] font-normal" />
              </label>
              {isUploading ? <p role="status" className="text-[12px]">Subiendo comprobante…</p> : null}
              {receiptKey ? <p className="text-[12px] text-primary">Comprobante listo{receiptName ? `: ${receiptName}` : ""}.</p> : null}
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={busy || isUploading || (savedMethod !== "efectivo" && !reference.trim())} className="rounded bg-primary px-3 py-2 text-[12px] font-bold text-white disabled:opacity-50">{busy ? "Guardando…" : `Confirmar pago de ${formatPEN(amountCents / 100)}`}</button>
                <button type="button" onClick={() => setConfirmingPayment(false)} className="rounded border px-3 py-2 text-[12px] font-bold">Volver</button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setMethod(savedMethod ?? "transferencia"); setDestination(savedDestination ?? ""); setEditingPreparation(true); }} className="rounded border px-3 py-2 text-[12px] font-bold">Editar preparación</button>
              <button type="button" onClick={() => setConfirmingPayment(true)} className="rounded bg-primary px-3 py-2 text-[12px] font-bold text-white">Registrar pago realizado</button>
            </div>
          )}
        </div>
      )}
      {error ? <p role="alert" className="text-[12px] text-red-700">{error}</p> : null}
    </section>
  );
}
