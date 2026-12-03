"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: "Arial, sans-serif", margin: 0, minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <main>
          <h1>AlpaRed no pudo continuar</h1>
          <button type="button" onClick={reset}>Reintentar</button>
        </main>
      </body>
    </html>
  );
}
