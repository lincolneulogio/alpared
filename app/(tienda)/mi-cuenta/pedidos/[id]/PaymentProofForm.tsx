"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Paperclip } from "lucide-react";

import { HTTPError } from "ky";

import { api, readApiError } from "@/lib/http";
import { useUploadThing } from "@/lib/uploadthing";

const ACCEPTED_FILES = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_BYTES = 4 * 1024 * 1024;

interface PaymentProofFormProps {
  orderId: string;
  hasReceipt: boolean;
  currentReference: string | null;
}

/** El cliente registra el número de operación de su Yape o transferencia y adjunta la captura. */
export function PaymentProofForm({ orderId, hasReceipt, currentReference }: PaymentProofFormProps) {
  const queryClient = useQueryClient();
  const [reference, setReference] = useState(currentReference ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { startUpload } = useUploadThing("customerPaymentReceipt");

  function pickFile(next: File | null) {
    if (next && next.size > MAX_BYTES) {
      setMessage({ tone: "error", text: "La captura pesa más de 4 MB. Envía una imagen más liviana." });
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setMessage(null);
    setFile(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reference.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      let receiptKey: string | undefined;
      if (file) {
        const uploaded = await startUpload([file], { orderId });
        receiptKey = uploaded?.[0]?.customId ?? undefined;
        if (!receiptKey) throw new Error("No se pudo subir la captura. Inténtalo de nuevo.");
      }
      await api.post(`orders/${encodeURIComponent(orderId)}/payment-reference`, { json: { reference: reference.trim(), receiptKey } });
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ tone: "ok", text: "Pago informado. AlpaRed lo verificará y te avisará por correo." });
      await queryClient.invalidateQueries({ queryKey: ["account"] });
    } catch (cause) {
      const text = cause instanceof HTTPError ? await readApiError(cause, "No se pudo registrar el pago.") : cause instanceof Error ? cause.message : "No se pudo registrar el pago.";
      setMessage({ tone: "error", text });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-2">
      <label className="block font-bold">Número de operación
        <input value={reference} required onChange={(event) => setReference(event.target.value)} maxLength={120} className="mt-1 w-full rounded border p-2 font-normal" />
      </label>
      <label className="block font-bold">
        Captura del pago <span className="font-normal text-[#66736a]">(opcional, recomendado)</span>
        <input ref={fileInput} type="file" accept={ACCEPTED_FILES} onChange={(event) => pickFile(event.target.files?.[0] ?? null)} className="mt-1 block w-full text-[12px] font-normal file:mr-2 file:rounded file:border-0 file:bg-[#eef3ec] file:px-2 file:py-1.5 file:font-semibold file:text-primary" />
      </label>
      {hasReceipt && !file ? (
        <p className="flex items-center gap-1.5 text-[#1a7f4b]"><CheckCircle2 size={14} aria-hidden /> Ya adjuntaste una captura. Si eliges otra, reemplazará a la anterior.</p>
      ) : null}
      <button type="submit" disabled={busy || !reference.trim()} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 font-bold text-white disabled:opacity-50">
        {file ? <Paperclip size={14} aria-hidden /> : null}
        {busy ? "Enviando…" : currentReference ? "Actualizar pago informado" : "Informar pago"}
      </button>
      {message ? <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "text-red-700" : "text-[#1a7f4b]"}>{message.text}</p> : null}
    </form>
  );
}
