"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Mail, User } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthInput } from "@/components/auth/AuthInput";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { PhoneInput } from "@/components/auth/PhoneInput";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { signUpSchema } from "@/lib/validations/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: `${formData.get("firstName") ?? ""} ${formData.get("lastName") ?? ""}`.trim(),
      email: formData.get("email"),
      phoneNumber: `+51${String(formData.get("phoneNumber") ?? "").replace(/\D/g, "")}`,
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      termsAccepted: formData.get("terms") === "on",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.");
      return;
    }

    setLoading(true);
    try {
      const signUpData = {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        phoneNumber: parsed.data.phoneNumber,
        termsAccepted: parsed.data.termsAccepted,
        callbackURL: "/verificar/confirmada",
      };
      const { error: signUpError } = await authClient.signUp.email(signUpData);
      if (signUpError) {
        setError(signUpError.message ?? "No se pudo crear la cuenta.");
        return;
      }
      router.push(`/correo-enviado?email=${encodeURIComponent(parsed.data.email)}`);
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard compact>
        <div className="mb-3">
          <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[32px]">Crear cuenta</h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#475467]">Completa tus datos para crear tu cuenta en AlpaRed.</p>
        </div>

        <form className="space-y-2.5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-2">
            <AuthInput id="firstName" name="firstName" label="Nombres" placeholder="Lincoln" autoComplete="given-name" required icon={<User size={16} />} />
            <AuthInput id="lastName" name="lastName" label="Apellidos" placeholder="Eulogio Huanca" autoComplete="family-name" required icon={<User size={16} />} />
          </div>
          <AuthInput id="email" name="email" label="Correo electrónico" placeholder="tu@email.com" type="email" autoComplete="email" required icon={<Mail size={16} />} />
          <PhoneInput id="phoneNumber" label="Teléfono" required />
          <div className="grid grid-cols-1 gap-2">
            <PasswordInput id="password" name="password" label="Contraseña" autoComplete="new-password" required onChange={(event) => setPassword(event.target.value)} />
            <PasswordInput id="confirmPassword" name="confirmPassword" label="Confirmar contraseña" autoComplete="new-password" required />
          </div>
          <PasswordRequirements password={password} />
          <label className="flex items-start gap-2.5 pt-1 text-[13px] leading-relaxed text-[#475467]">
            <input name="terms" type="checkbox" required className="mt-0.5 size-[18px] shrink-0 accent-[#064B38]" />
            <span>Acepto los <Link href="/terminos" className="font-semibold text-[#064B38]">Términos y condiciones</Link> y la <Link href="/privacidad" className="font-semibold text-[#064B38]">Política de privacidad</Link>.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={loading} className="mt-1 h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70">
            {loading ? <>Creando cuenta <Loader2 size={18} className="ml-1.5 animate-spin" /></> : <>Crear cuenta <ArrowRight size={18} className="ml-1.5" /></>}
          </Button>
        </form>

        <p className="mt-4 text-center text-[13px] text-[#667085]">¿Ya tienes una cuenta? <Link href="/login" className="font-semibold text-[#064B38] underline underline-offset-2 hover:text-[#EBA61A]">Iniciar sesión</Link></p>
      </AuthCard>
    </AuthLayout>
  );
}
