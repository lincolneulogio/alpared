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

/** Activación obligatoria de la verificación en dos pasos para el personal del panel. */
export default async function TwoFactorSetupPage() {
  const session = await requireRole(["ADMIN", "SUPERADMIN"]);
  const enabled = await hasTwoFactorEnabled(session.user.id);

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
            {enabled
              ? `Hola ${session.user.name}, tu acceso al panel está protegido con un segundo factor.`
              : `Hola ${session.user.name}, para proteger los pedidos, pagos y datos de clientes, el personal debe activar un segundo factor antes de usar el panel.`}
          </p>
        </div>
        <TwoFactorSetup enabled={enabled} />
      </AuthCard>
    </AuthLayout>
  );
}
