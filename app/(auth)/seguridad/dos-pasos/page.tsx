import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { TwoFactorSetup } from "@/components/auth/TwoFactorSetup";
import { hasTwoFactorEnabled, requireRole } from "@/lib/auth-guards";

export const metadata: Metadata = {
  title: "Verificación en dos pasos",
  robots: { index: false, follow: false },
};

/** Activación de verificación en dos pasos para clientes y personal del panel. */
export default async function TwoFactorSetupPage() {
  const session = await requireRole(["CUSTOMER", "ADMIN", "SUPERADMIN"]);
  const isCustomer = session.user.role === "CUSTOMER";
  const enabled = await hasTwoFactorEnabled(session.user.id);
  const returnTo = isCustomer ? "/mi-cuenta/perfil" : "/panel";

  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        <div className="mb-6">
          <span className="mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-[#064B38]/10 text-[#064B38]">
            <ShieldCheck size={22} aria-hidden="true" />
          </span>
          <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[30px]">
            Verificación en dos pasos
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#475467]">
            {isCustomer
              ? enabled
                ? `Hola ${session.user.name}, tu cuenta está protegida con un segundo factor. Puedes desactivarlo cuando quieras.`
                : `Hola ${session.user.name}, puedes activar esta protección adicional de forma opcional para tu cuenta.`
              : enabled
                ? `Hola ${session.user.name}, tu acceso al panel está protegido con un segundo factor.`
                : `Hola ${session.user.name}, para proteger los pedidos, pagos y datos de clientes, el personal debe activar un segundo factor antes de usar el panel.`}
          </p>
        </div>
        <TwoFactorSetup enabled={enabled} returnTo={returnTo} allowDisable={isCustomer} />
      </AuthCard>
    </AuthLayout>
  );
}
