import Link from "next/link";
import { Mail } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthLayout } from "@/components/auth/AuthLayout";

export default function VerificarPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        <div className="mb-5 flex justify-center"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0EA]"><Mail size={28} className="text-[#064B38]" /></div></div>
        <div className="mb-6 text-center">
          <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[30px]">Verifica tu correo</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#475467]">Abre el enlace de verificación que enviamos a tu correo. El enlace es de un solo uso y vence por seguridad.</p>
        </div>
        <p className="text-center text-sm text-[#667085]">¿No encuentras el mensaje? Revisa la carpeta de spam o solicita que te lo enviemos nuevamente desde la pantalla de correo enviado.</p>
        <div className="mt-6 text-center"><Link href="/login" className="text-[13.5px] font-medium text-[#064B38] underline underline-offset-2">Volver al inicio de sesión</Link></div>
      </AuthCard>
    </AuthLayout>
  );
}
