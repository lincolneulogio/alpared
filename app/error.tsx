"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <p className="text-sm font-semibold text-primary">Algo salió mal</p>
      <h1 className="font-heading text-3xl font-bold">No pudimos mostrar esta página</h1>
      <p className="max-w-md text-sm text-muted-foreground">El error quedó registrado. Puedes reintentar o volver al inicio.</p>
      <div className="flex gap-3">
        <button type="button" onClick={reset} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">Reintentar</button>
        <Link href="/" className="rounded-lg border px-4 py-2 text-sm font-bold">Ir al inicio</Link>
      </div>
    </main>
  );
}
