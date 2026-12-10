"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, Loader2, ShieldCheck } from "lucide-react";

import { AuthInput } from "@/components/auth/AuthInput";
import { BackupCodesList } from "@/components/auth/BackupCodesList";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { generateQrDataUrl } from "@/lib/orders/qr";
import { manualEntrySecret, totpCodeSchema, twoFactorErrorMessage } from "@/lib/validations/two-factor";

type Stage =
  | { name: "password" }
  | { name: "verify"; qr: string; secret: string | null; backupCodes: string[] }
  | { name: "done"; backupCodes: string[] };

const submitClass = "h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23] disabled:opacity-70";

function SubmitButton({ loading, label }: { loading: boolean; label: string }): React.JSX.Element {
  return (
    <Button type="submit" disabled={loading} className={submitClass}>
      {label} {loading ? <Loader2 size={18} className="ml-1.5 animate-spin" /> : <ArrowRight size={18} className="ml-1.5" />}
    </Button>
  );
}

function ErrorText({ message }: { message: string }): React.JSX.Element | null {
  return message ? <p role="alert" className="text-sm text-red-700">{message}</p> : null;
}

function readPassword(event: FormEvent<HTMLFormElement>): string {
  return String(new FormData(event.currentTarget).get("password") ?? "");
}

/** Activa la verificación en dos pasos (contraseña → QR → código) o regenera los códigos de respaldo. */
export function TwoFactorSetup({ enabled, returnTo, allowDisable = false }: { enabled: boolean; returnTo: string; allowDisable?: boolean }): React.JSX.Element {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "password" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setError("");
    setLoading(true);
    try {
      await task();
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  const startSetup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = readPassword(event);
    void run(async () => {
      const { data, error: enableError } = await authClient.twoFactor.enable({ password, method: "totp" });
      if (enableError || data?.method !== "totp") {
        setError(twoFactorErrorMessage(enableError, "No se pudo iniciar la activación."));
        return;
      }
      const qr = await generateQrDataUrl(data.totpURI, { width: 220 });
      setStage({ name: "verify", qr, secret: manualEntrySecret(data.totpURI), backupCodes: data.backupCodes });
    });
  };

  const confirmCode = (event: FormEvent<HTMLFormElement>, backupCodes: string[]) => {
    event.preventDefault();
    const parsed = totpCodeSchema.safeParse(new FormData(event.currentTarget).get("code") ?? "");
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa el código.");
      return;
    }
    void run(async () => {
      const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code: parsed.data });
      if (verifyError) {
        setError(twoFactorErrorMessage(verifyError, "No se pudo verificar el código."));
        return;
      }
      setStage({ name: "done", backupCodes });
    });
  };

  const regenerateCodes = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = readPassword(event);
    void run(async () => {
      const { data, error: codesError } = await authClient.twoFactor.generateBackupCodes({ password });
      if (codesError || !data) {
        setError(twoFactorErrorMessage(codesError, "No se pudieron generar los códigos."));
        return;
      }
      setStage({ name: "done", backupCodes: data.backupCodes });
    });
  };

  const disableTwoFactor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = readPassword(event);
    void run(async () => {
      const { error: disableError } = await authClient.twoFactor.disable({ password });
      if (disableError) {
        setError(twoFactorErrorMessage(disableError, "No se pudo desactivar la verificación."));
        return;
      }
      router.push(returnTo);
    });
  };

  if (stage.name === "done") {
    return (
      <div className="space-y-5">
        <p className="flex items-center gap-2 rounded-xl bg-[#ecfdf3] p-3 text-[14px] font-semibold text-[#05603a]">
          <ShieldCheck size={18} aria-hidden="true" /> La verificación en dos pasos está activa.
        </p>
        <BackupCodesList codes={stage.backupCodes} />
        <Link href={returnTo} className="flex h-[52px] w-full items-center justify-center rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white hover:bg-[#103B23]">
          {allowDisable ? "Volver a mi perfil" : "Ir al panel"} <ArrowRight size={18} className="ml-1.5" />
        </Link>
      </div>
    );
  }

  if (stage.name === "verify") {
    return (
      <form noValidate className="space-y-4" onSubmit={(event) => confirmCode(event, stage.backupCodes)}>
        <ol className="list-decimal space-y-1 pl-5 text-[14px] text-[#475467]">
          <li>Abre tu app autenticadora y escanea este código QR.</li>
          <li>Escribe el código de 6 dígitos que muestra la app.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL generado en el navegador */}
        <img src={stage.qr} alt="Código QR para tu app autenticadora" width={220} height={220} className="mx-auto rounded-xl border border-[#e5e8e3]" />
        {stage.secret ? (
          <p className="text-center text-[12.5px] text-[#667085]">
            ¿No puedes escanearlo? Ingresa esta clave: <span className="font-mono font-semibold text-[#101828]">{stage.secret}</span>
          </p>
        ) : null}
        <AuthInput id="code" name="code" label="Código de verificación" placeholder="123456" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus icon={<KeyRound size={18} />} />
        <ErrorText message={error} />
        <SubmitButton loading={loading} label="Activar verificación" />
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <form noValidate className="space-y-4" onSubmit={enabled ? regenerateCodes : startSetup}>
        <p className="text-[14px] leading-relaxed text-[#475467]">
          {enabled
            ? "Tu cuenta ya tiene la verificación en dos pasos activa. Si perdiste o usaste tus códigos de respaldo, genera unos nuevos: los anteriores dejarán de funcionar."
            : "Confirma tu contraseña para empezar. Necesitarás una app autenticadora en tu teléfono."}
        </p>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
        <ErrorText message={error} />
        <SubmitButton loading={loading} label={enabled ? "Generar nuevos códigos" : "Continuar"} />
        {allowDisable || enabled ? (
          <Link href={returnTo} className="block text-center text-[13px] font-semibold text-[#064B38] hover:text-[#EBA61A]">
            {allowDisable ? "Volver a mi perfil" : "Volver al panel"}
          </Link>
        ) : null}
      </form>
      {enabled && allowDisable ? (
        <form noValidate className="space-y-3 border-t border-[#e5e8e3] pt-4" onSubmit={disableTwoFactor}>
          <p className="text-[13px] leading-relaxed text-[#475467]">
            Si ya no quieres usar esta protección, confirma tu contraseña para desactivarla.
          </p>
          <PasswordInput id="disable-password" name="password" autoComplete="current-password" />
          <ErrorText message={error} />
          <Button type="submit" variant="outline" disabled={loading} className="h-[48px] w-full border-red-300 text-[14px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-70">
            Desactivar verificación {loading ? <Loader2 size={17} className="ml-1.5 animate-spin" /> : null}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
