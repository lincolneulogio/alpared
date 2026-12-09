"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthInput } from "@/components/auth/AuthInput";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { resetRequestSchema } from "@/lib/validations/auth";

export default function RecuperarContrasenaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Ingresa un correo válido.");
      return;
    }

    setLoading(true);
    try {
      const { error: requestError } = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo: `${window.location.origin}/nueva-contrasena`,
      });
      if (requestError) {
        setError(requestError.message ?? "No se pudo enviar el enlace.");
        return;
      }
      router.push(`/correo-enviado?flow=password&email=${encodeURIComponent(parsed.data.email)}`);
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        <div className="mb-5 flex justify-center"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0EA]"><Lock size={28} className="text-[#064B38]" strokeWidth={1.8} /></div></div>
        <div className="mb-6 text-center">
          <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[30px]">Recupera tu contraseña</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#475467]">Ingresa tu correo y te enviaremos un enlace para restablecerla.</p>
        </div>
        <form noValidate className="space-y-4" onSubmit={handleSubmit}>
          <AuthInput id="email" name="email" label="Correo electrónico" placeholder="tu@email.com" type="email" autoComplete="email" icon={<Mail size={16} />} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={loading} className="h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70">
            {loading ? <>Enviando <Loader2 size={18} className="ml-1.5 animate-spin" /></> : <>Enviar enlace <ArrowRight size={18} className="ml-1.5" /></>}
          </Button>
        </form>
        <div className="mt-6 text-center"><Link href="/login" className="text-[13.5px] font-medium text-[#344054] underline underline-offset-2 hover:text-[#064B38]">Volver al inicio de sesión</Link></div>
      </AuthCard>
    </AuthLayout>
  );
}
