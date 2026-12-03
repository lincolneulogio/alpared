import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="font-heading text-3xl font-bold">Esta página no existe</h1>
      <Link href="/" className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">Volver al inicio</Link>
    </main>
  );
}
