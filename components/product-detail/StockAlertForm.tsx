"use client";

import { useState, type FormEvent } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { api, readApiError } from "@/lib/http";

/** "Avísame cuando haya": guarda el correo y se escribe una sola vez cuando el artículo vuelva. */
export function StockAlertForm({ slug, productName }: { slug: string; productName: string }) {
  const { data } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const value = email || data?.user?.email || "";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post(`catalog/products/${encodeURIComponent(slug)}/stock-alert`, { json: { email: value.trim() } });
      setDone(true);
    } catch (cause) {
      setError(await readApiError(cause, "No pudimos registrar el aviso. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-[#eef3ec] p-3 text-[12.5px] text-[#1a7f4b] dark:bg-[#1b3427] dark:text-[#78c895]">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden />
        Listo. Te escribiremos a {value} cuando {productName} vuelva a estar disponible.
      </p>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-3 rounded-lg border border-[#e4ebe2] p-3 dark:border-[#304036]">
      <label htmlFor="stock-alert-email" className="flex items-center gap-1.5 text-[13px] font-bold text-[#17251c] dark:text-[#e8efe9]">
        <BellRing size={15} className="text-primary dark:text-[#78c895]" aria-hidden /> Avísame cuando haya
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="stock-alert-email"
          type="email"
          required
          autoComplete="email"
          value={value}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tu@correo.com"
          maxLength={254}
          className="min-w-0 flex-1 rounded-lg border border-[#d8ded8] px-3 py-2 text-[13px] dark:border-[#304036] dark:bg-input"
        />
        <button type="submit" disabled={busy || !value.trim()} className="shrink-0 rounded-lg bg-primary px-3 py-2 text-[12.5px] font-bold text-white hover:bg-primary-hover disabled:opacity-50">
          {busy ? "Enviando…" : "Avisarme"}
        </button>
      </div>
      {error ? <p role="alert" className="mt-1.5 text-[12px] text-red-700">{error}</p> : null}
      <p className="mt-1.5 text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">Solo usaremos tu correo para este aviso, una vez.</p>
    </form>
  );
}
