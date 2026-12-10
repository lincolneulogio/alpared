"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Mail } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthInput } from "@/components/auth/AuthInput";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { TwoFactorStep } from "@/components/auth/TwoFactorStep";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import type { UserRole } from "@/lib/store/session-store";
import { signInSchema } from "@/lib/validations/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"credentials" | "two-factor">("credentials");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Revisa tus datos e inténtalo nuevamente.",
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await authClient.signIn.email({
        ...parsed.data,
        rememberMe: formData.get("remember") === "on",
      });
      if (signInError) {
        setError(signInError.message ?? "No se pudo iniciar sesión.");
        return;
      }
      if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
        setStep("two-factor");
        return;
      }
      await goToHome();
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  async function goToHome() {
    const { data: sessionData } = await authClient.getSession();
    const roleValue = (sessionData?.user as { role?: unknown } | undefined)
      ?.role;
    const role: UserRole | null =
      roleValue === "CUSTOMER" ||
      roleValue === "ADMIN" ||
      roleValue === "SUPERADMIN"
        ? roleValue
        : null;
    const home = role === "CUSTOMER" ? "/mi-cuenta" : "/panel";
    const next = searchParams.get("next");
    const allowedNext = Boolean(
      next?.startsWith("/") &&
      !next.startsWith("//") &&
      ((role !== "CUSTOMER" &&
        (next.startsWith("/panel") ||
          next.startsWith("/staff") ||
          next.startsWith("/superadmin"))) ||
        (role === "CUSTOMER" && next.startsWith("/mi-cuenta"))),
    );
    router.push(allowedNext && next ? next : home);
    router.refresh();
  }

  if (step === "two-factor") {
    return (
      <TwoFactorStep
        onVerified={goToHome}
        onCancel={() => {
          setError("");
          setStep("credentials");
        }}
      />
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[32px]">
          Iniciar sesión
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#475467]">
          Bienvenido de vuelta, ingresa a tu cuenta para continuar.
        </p>
        {searchParams.get("inactividad") === "1" && (
          <div className="mt-3.5 rounded-xl border border-[#eba61a]/40 bg-[#fffbeb] p-3 text-[13.5px] font-medium text-[#92400e]">
            Tu sesión se cerró automáticamente tras 30 minutos de inactividad
            por seguridad. Por favor, ingresa nuevamente.
          </div>
        )}
      </div>

      <form noValidate className="space-y-4" onSubmit={handleSubmit}>
        <AuthInput
          id="email"
          name="email"
          label="Correo electrónico"
          placeholder="tu@email.com"
          type="email"
          autoComplete="email"
          icon={<Mail size={18} />}
        />
        <div className="space-y-1.5">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
          />
          <div className="text-right">
            <Link
              href="/recuperar-contrasena"
              className="text-sm font-semibold text-[#064B38] hover:text-[#EBA61A]"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-sm text-[#344054]">
          <input
            id="remember"
            name="remember"
            type="checkbox"
            defaultChecked
            className="size-[18px] accent-[#064B38]"
          />
          Recordarme
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="mt-1 h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70"
        >
          {loading ? (
            <>
              Ingresando <Loader2 size={18} className="ml-1.5 animate-spin" />
            </>
          ) : (
            <>
              Iniciar sesión <ArrowRight size={18} className="ml-1.5" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-[#667085]">
        ¿No tienes una cuenta?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#064B38] hover:text-[#EBA61A]"
        >
          Regístrate aquí
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />
      <AuthCard>
        <Suspense
          fallback={
            <p className="py-10 text-center text-sm text-[#667085]">
              Cargando...
            </p>
          }
        >
          <LoginForm />
        </Suspense>
      </AuthCard>
    </AuthLayout>
  );
}
