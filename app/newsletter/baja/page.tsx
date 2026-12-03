"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Mail } from "lucide-react";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [busy, setBusy] = useState(false);

  async function unsubscribe() {
    setBusy(true);
    setState("idle");
    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error("No se pudo procesar la baja");
      setState("done");
    } catch {
      setState("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf8f1] px-4 py-12">
      <section className="w-full max-w-lg rounded-2xl bg-white p-7 text-center shadow-[0_8px_32px_rgba(0,0,0,0.08)] sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eef3ec] text-primary"><Mail size={24} /></span>
        {state === "done" ? <>
          <span className="mx-auto mt-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#e7f3ea] text-[#1a7f4b]"><Check size={20} /></span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-[#17251c]">Suscripción cancelada</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#66736a]">Ya no recibirás campañas de correo de AlpaRed. Puedes volver a suscribirte desde nuestra tienda cuando quieras.</p>
        </> : <>
          <h1 className="mt-5 font-heading text-2xl font-bold text-[#17251c]">Cancelar suscripción</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#66736a]">Confirma si deseas dejar de recibir novedades y campañas de AlpaRed.</p>
          <button type="button" onClick={() => void unsubscribe()} disabled={!token || busy} className="mt-6 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">{busy ? "Procesando…" : "Cancelar mi suscripción"}</button>
          {!token || state === "error" ? <p role="alert" className="mt-3 text-sm text-red-700">El enlace no es válido o ya no está disponible.</p> : null}
        </>}
        <p className="mt-6 text-xs text-[#66736a]"><Link className="font-semibold text-primary underline" href="/">Volver a AlpaRed</Link></p>
      </section>
    </main>
  );
}

export default function UnsubscribePage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-[#faf8f1] text-sm text-[#66736a]">Cargando…</main>}><UnsubscribeContent /></Suspense>;
}
