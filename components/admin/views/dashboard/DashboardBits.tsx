import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Enlace de acción de las tarjetas (p. ej. «Ver estadísticas →»). */
export function CardLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]", className)}>
      {children} <ArrowRight size={13} />
    </Link>
  );
}

/** Fila de estado (cargando, vacío, error) dentro de las listas del dashboard. */
export function StatusItem({ children }: { children: ReactNode }) {
  return <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">{children}</li>;
}

/** Bloque centrado de estado (cargando, vacío, error) con la altura del gráfico. */
export function ChartMessage({ children }: { children: ReactNode }) {
  return <div className="flex h-44 items-center justify-center text-[12.5px] text-[#66736a] dark:text-gray-300">{children}</div>;
}
