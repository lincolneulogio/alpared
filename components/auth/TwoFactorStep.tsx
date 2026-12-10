"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, Loader2, ShieldCheck } from "lucide-react";

import { AuthInput } from "@/components/auth/AuthInput";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { backupCodeSchema, totpCodeSchema, twoFactorErrorMessage } from "@/lib/validations/two-factor";

type Props = {
  /** Se llama cuando el segundo factor se validó y la sesión quedó creada. */
  onVerified: () => Promise<void> | void;
  /** Vuelve al formulario de correo y contraseña. */
  onCancel: () => void;
};

/** Segundo paso del inicio de sesión: código de la app autenticadora o código de respaldo. */
export function TwoFactorStep({ onVerified, onCancel }: Props): React.JSX.Element {
  const [useBackup, setUseBackup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const trustDevice = formData.get("trustDevice") === "on";
    const parsed = (useBackup ? backupCodeSchema : totpCodeSchema).safeParse(formData.get("code") ?? "");
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa el código.");
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = useBackup
        ? await authClient.twoFactor.verifyBackupCode({ code: parsed.data, trustDevice })
        : await authClient.twoFactor.verifyTotp({ code: parsed.data, trustDevice });
      if (verifyError) {
        setError(twoFactorErrorMessage(verifyError, "No se pudo verificar el código."));
        return;
      }
      await onVerified();
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <span className="mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-[#064B38]/10 text-[#064B38]">
          <ShieldCheck size={22} aria-hidden="true" />
        </span>
        <h1 className="font-outfit text-[26px] font-bold leading-tight tracking-tight text-[#064B38] sm:text-[30px]">
          Verificación en dos pasos
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#475467]">
          {useBackup
            ? "Ingresa uno de los códigos de respaldo que guardaste al activar la verificación. Cada código sirve una sola vez."
            : "Abre tu app autenticadora (Google Authenticator, Microsoft Authenticator, 1Password…) e ingresa el código de 6 dígitos."}
        </p>
      </div>

      <form noValidate className="space-y-4" onSubmit={handleSubmit}>
        <AuthInput
          key={useBackup ? "backup" : "totp"}
          id="code"
          name="code"
          label={useBackup ? "Código de respaldo" : "Código de verificación"}
          placeholder={useBackup ? "xxxxx-xxxxx" : "123456"}
          inputMode={useBackup ? "text" : "numeric"}
          autoComplete="one-time-code"
          autoFocus
          maxLength={useBackup ? 32 : 7}
          icon={<KeyRound size={18} />}
        />
        <label className="flex items-center gap-2.5 text-sm text-[#344054]">
          <input id="trustDevice" name="trustDevice" type="checkbox" className="size-[18px] accent-[#064B38]" />
          Confiar en este dispositivo durante 7 días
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
              Verificando <Loader2 size={18} className="ml-1.5 animate-spin" />
            </>
          ) : (
            <>
              Verificar <ArrowRight size={18} className="ml-1.5" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => {
            setError("");
            setUseBackup((value) => !value);
          }}
          className="font-semibold text-[#064B38] hover:text-[#EBA61A]"
        >
          {useBackup ? "Usar el código de la app autenticadora" : "¿No tienes tu teléfono? Usa un código de respaldo"}
        </button>
        <button type="button" onClick={onCancel} className="text-[#667085] hover:text-[#064B38]">
          Volver al inicio de sesión
        </button>
      </div>
    </>
  );
}
