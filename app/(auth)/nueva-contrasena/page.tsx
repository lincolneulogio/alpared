"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { passwordSchema } from "@/lib/validations/auth";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    if (!token) {
      setError("El enlace no es válido o ya venció. Solicita uno nuevo.");
      return;
    }
    const passwordResult = passwordSchema.safeParse(newPassword);
    if (!passwordResult.success) {
      setError(passwordResult.error.issues[0]?.message ?? "La contraseña no cumple los requisitos.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await authClient.resetPassword({ newPassword, token });
      if (resetError) {
        setError(resetError.message ?? "No se pudo actualizar la contraseña.");
        return;
      }
      router.push("/contrasena-actualizada");
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="mb-5 flex justify-center"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0EA]"><Lock size={28} className="text-[#064B38]" strokeWidth={1.8} /></div></div>
      <div className="mb-6 text-center">
        <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[30px]">Nueva contraseña</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[#475467]">Crea una nueva contraseña para tu cuenta.</p>
      </div>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <PasswordInput id="newPassword" name="newPassword" label="Nueva contraseña" autoComplete="new-password" required onChange={(event) => setPassword(event.target.value)} />
          <PasswordRequirements password={password} />
        </div>
        <PasswordInput id="confirmPassword" name="confirmPassword" label="Confirmar nueva contraseña" autoComplete="new-password" required />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button type="submit" disabled={loading} className="mt-1 h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70">
          {loading ? <>Actualizando <Loader2 size={18} className="ml-1.5 animate-spin" /></> : <>Actualizar contraseña <ArrowRight size={18} className="ml-1.5" /></>}
        </Button>
      </form>
      <div className="mt-5 text-center"><Link href="/login" className="text-[13.5px] font-medium text-[#344054] underline underline-offset-2 hover:text-[#064B38]">Volver al inicio de sesión</Link></div>
    </>
  );
}

export default function NuevaContrasenaPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        <Suspense fallback={<p className="py-10 text-center text-sm text-[#667085]">Cargando...</p>}><ResetPasswordForm /></Suspense>
      </AuthCard>
    </AuthLayout>
  );
}
