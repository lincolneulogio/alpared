"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

/** Estado de consulta para el personal que llega a una ruta de compra. */
export function StaffStoreNotice({ checking = false }: { checking?: boolean }) {
  return (
    <section
      role={checking ? "status" : undefined}
      aria-busy={checking || undefined}
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:py-24"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f0ea] text-primary dark:bg-[#1b3427] dark:text-[#78c895]">
        {checking ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-current/25 border-t-current" aria-hidden />
        ) : (
          <ShieldCheck size={26} aria-hidden />
        )}
      </span>
      <h1 className="mt-4 font-heading text-[22px] font-bold text-[#17251c] dark:text-[#e8efe9]">
        {checking ? "Verificando tu sesión" : "Tienda en modo consulta"}
      </h1>
      <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-[#66736a] dark:text-[#a4b0a7]">
        {checking
          ? "Estamos preparando la vista adecuada para tu cuenta."
          : "La cuenta de personal puede revisar el catálogo. Las compras, favoritos y datos de cliente están disponibles para clientes y visitantes."}
      </p>
      {!checking ? (
        <div className="mt-6 flex flex-col justify-center gap-3 min-[420px]:flex-row">
          <Link
            href="/panel"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Ir al panel
            <ArrowRight size={15} aria-hidden />
          </Link>
          <Link
            href="/catalogo"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#d9e3d6] px-5 py-2.5 text-[13.5px] font-semibold text-primary transition-colors hover:bg-[#eef3ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-[#304036] dark:text-[#78c895] dark:hover:bg-[#1b3427]"
          >
            Seguir viendo el catálogo
          </Link>
        </div>
      ) : null}
    </section>
  );
}
