"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { Button } from "@/components/ui/button";
import { api, readApiError } from "@/lib/http";
import { passwordSchema } from "@/lib/validations/auth";

function InvitationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      setError(passwordResult.error.issues[0]?.message ?? "La contraseña no cumple los requisitos.");
      return;
    }
    if (password !== formData.get("confirmPassword")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (!token) {
      setError("El enlace de invitación está incompleto.");
      return;
    }

    setLoading(true);
    try {
      await api.post("staff-invitations/accept", { json: { token, password } });
      setAccepted(true);
    } catch (submitError) {
      setError(await readApiError(submitError, "No se pudo activar la cuenta. Inténtalo nuevamente."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        {accepted ? (
          <div className="py-3 text-center">
            <h1 className="font-outfit text-[26px] font-bold text-[#064B38] sm:text-[32px]">Cuenta activada</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475467]">Ya puedes iniciar sesión en el panel de AlpaRed con tu correo y la contraseña que acabas de crear.</p>
            <Button onClick={() => router.push("/login")} className="mt-6 h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23]">
              Ir a iniciar sesión <ArrowRight size={18} className="ml-1.5" />
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[32px]">Activa tu cuenta</h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#475467]">Crea una contraseña para aceptar tu invitación al equipo de AlpaRed.</p>
            </div>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <PasswordInput id="password" name="password" label="Contraseña" autoComplete="new-password" required onChange={(event) => setPassword(event.target.value)} />
              <PasswordRequirements password={password} />
              <PasswordInput id="confirmPassword" name="confirmPassword" label="Confirmar contraseña" autoComplete="new-password" required />
              {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
              <Button type="submit" disabled={loading || !token} className="h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70">
                {loading ? <>Activando cuenta <Loader2 size={18} className="ml-1.5 animate-spin" /></> : <>Aceptar invitación <ArrowRight size={18} className="ml-1.5" /></>}
              </Button>
            </form>
            {!token ? <p className="mt-5 text-center text-[13px] text-[#667085]">Solicita al administrador que te envíe una invitación vigente.</p> : null}
          </>
        )}
        <p className="mt-6 text-center text-[13px] text-[#667085]">¿Ya activaste tu cuenta? <Link href="/login" className="font-semibold text-[#064B38] underline underline-offset-2 hover:text-[#EBA61A]">Iniciar sesión</Link></p>
      </AuthCard>
    </AuthLayout>
  );
}

export default function InvitationPage() {
  return <Suspense fallback={<p className="py-10 text-center text-sm text-[#667085]">Cargando invitación…</p>}><InvitationForm /></Suspense>;
}
