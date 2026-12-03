"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Mail, RotateCcw } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

function SentEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "tu correo electrónico";
  const isPasswordReset = searchParams.get("flow") === "password";
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function resend() {
    setSending(true);
    setMessage("");
    setError("");
    try {
      const result = isPasswordReset
        ? await authClient.requestPasswordReset({
            email,
            redirectTo: `${window.location.origin}/nueva-contrasena`,
          })
        : await authClient.sendVerificationEmail({
            email,
            callbackURL: "/verificar/confirmada",
          });
      if (result.error) {
        setError(result.error.message ?? "No se pudo reenviar el correo.");
      } else {
        setMessage("Si la solicitud es válida, enviaremos un nuevo enlace a tu correo.");
      }
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthCard>
      <div className="mb-4 flex justify-center"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0EA]"><Mail size={28} className="text-[#064B38]" /></div></div>
      <div className="mb-5 text-center">
        <h1 className="font-outfit text-[24px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[28px]">Te hemos enviado un correo</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#475467]">
          {isPasswordReset ? "Enviamos instrucciones para restablecer tu contraseña a:" : "Enviamos un enlace para verificar tu cuenta a:"}
        </p>
      </div>
      <div className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-[#F4F6F0] px-4 py-2.5">
        <Mail size={15} className="shrink-0 text-[#064B38]" />
        <span className="break-all text-[14px] font-semibold text-[#101828]">{email}</span>
      </div>
      <p className="mb-5 text-center text-[12.5px] leading-relaxed text-[#98A2B3]">Revisa tu bandeja de entrada y la carpeta de spam.</p>
      {message && <p role="status" className="mb-3 text-center text-sm text-[#064B38]">{message}</p>}
      {error && <p role="alert" className="mb-3 text-center text-sm text-red-700">{error}</p>}
      <Button type="button" onClick={resend} disabled={sending} className="h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70">
        <RotateCcw size={17} className={`mr-2 ${sending ? "animate-spin" : ""}`} />{sending ? "Enviando..." : "Reenviar correo"}
      </Button>
      <p className="mt-3 text-center text-[12.5px] text-[#98A2B3]">Puedes solicitar otro enlace si no recibiste el correo.</p>
      <div className="my-5 h-px bg-[#E5E8E3]" />
      <div className="flex justify-center"><Link href="/login" className="flex items-center gap-1.5 text-[13.5px] font-medium text-[#344054] underline underline-offset-2 hover:text-[#064B38]"><ArrowLeft size={14} />Volver al inicio de sesión</Link></div>
    </AuthCard>
  );
}

export default function CorreoEnviadoPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />
      <Suspense fallback={<AuthCard><p className="py-10 text-center text-sm text-[#667085]">Cargando...</p></AuthCard>}>
        <SentEmailContent />
      </Suspense>
    </AuthLayout>
  );
}
