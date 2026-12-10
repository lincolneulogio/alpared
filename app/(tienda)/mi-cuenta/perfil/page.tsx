"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,

  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User,
  Camera,
} from "lucide-react";
import { AccountShell, useAccount } from "@/components/cuenta";
import { useSession } from "@/components/cuenta/SessionContext";
import { ACCEPTED_IMAGE_TYPES, useImageUpload } from "@/components/admin/ui/useImageUpload";

const inputClass =
  "w-full rounded-lg border border-[#e5e8e3] bg-white py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:bg-card dark:border-[#304036]";

export default function PerfilPage() {
  const { user, addresses, updateProfile, savingProfile } = useAccount();
  const { logout } = useSession();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoUpload = useImageUpload("profileImage", () => user.id, (url) => {
    void updateProfile({ image: url }).then(() => setPhotoError(null)).catch(() => setPhotoError("La foto se subió, pero no pudimos guardarla en tu perfil."));
  });

  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phoneNumber, setPhoneNumber] = useState(user.phone);

  const principal = addresses.find((a) => a.principal) ?? addresses[0];

  useEffect(() => {
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setPhoneNumber(user.phone);
  }, [user.id, user.firstName, user.lastName, user.phone]);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaved(false);
    setSaveError(null);
    try {
      await updateProfile({
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch {
      setSaveError("No pudimos guardar tus datos. Inténtalo de nuevo.");
    }
  };

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta", href: "/mi-cuenta" }, { label: "Mi perfil" }]}
      title="Mi perfil"
      subtitle="Gestiona tu información personal y mantén tus datos actualizados."
    >
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
        {/* Información personal */}
        <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6" aria-label="Información personal">
          <h2 className="flex items-center gap-2.5 font-heading text-[17px] font-bold">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eef3ec]">
              <User size={18} className="text-primary" />
            </span>
            Información personal
          </h2>
          <p className="mt-1 text-[12px] text-[#66736a]">Mantén tu información actualizada para una mejor experiencia de compra.</p>

          <form noValidate onSubmit={save} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-[12.5px] font-bold">
                Nombres <span className="text-red-500">*</span>
                <span className="relative mt-1.5 block font-normal">
                  <User size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94]" />
                  <input
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className={inputClass}
                  />
                </span>
              </label>
              <label className="block text-[12.5px] font-bold">
                Apellidos <span className="text-red-500">*</span>
                <span className="relative mt-1.5 block font-normal">
                  <User size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94]" />
                  <input
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={inputClass}
                  />
                </span>
              </label>
            </div>
            <div>
              <span className="block text-[12.5px] font-bold">
                Correo electrónico <span className="text-red-500">*</span>
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-3">
                <span className="relative min-w-60 flex-1 font-normal">
                  <Mail size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94]" />
                  <input type="email" readOnly value={user.email} className={inputClass} />
                </span>
                <span className={`inline-flex items-center gap-1.5 text-[12px] font-bold ${user.emailVerified ? "text-[#1a7f4b] dark:text-[#78c895]" : "text-amber-700 dark:text-amber-200"}`}>
                  <BadgeCheck size={15} />
                  {user.emailVerified ? "Correo verificado" : "Correo pendiente de verificación"}
                </span>
              </span>
            </div>
            <label className="block text-[12.5px] font-bold">
              Teléfono <span className="text-red-500 dark:text-red-400">*</span>
              <span className="relative mt-1.5 block font-normal">
                <Phone size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className={inputClass}
                />
              </span>
            </label>
            <div>
              <span className="block text-[12.5px] font-bold">
                Dirección principal <span className="text-red-500 dark:text-red-400">*</span>
              </span>
              <span className="relative mt-1.5 block font-normal">
                <MapPin size={15} className="pointer-events-none absolute top-3 left-3 text-[#929b94] dark:text-[#a4b0a7]" />
                <span className="block w-full rounded-lg border border-[#e5e8e3] bg-white py-2.5 pr-3 pl-9 text-[13px] text-[#475467] dark:bg-card dark:text-[#a4b0a7] dark:border-[#304036]">
                  {principal?.address ?? "Sin dirección guardada"}
                </span>
              </span>
              <p className="mt-1.5 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">Esta dirección se usará por defecto para tus compras.</p>
            </div>
            {saveError && <p role="alert" className="text-[12px] text-red-600 dark:text-red-400">{saveError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-[13px] font-bold text-white hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
              >
                <Save size={15} />
                {savingProfile ? "Guardando..." : saved ? "¡Cambios guardados!" : "Guardar cambios"}
              </button>
            </div>
          </form>
        </section>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {/* Foto */}
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Foto de perfil">
            <h2 className="flex items-center gap-2 text-[13.5px] font-bold">
              <User size={15} className="text-primary dark:text-[#78c895]" />
              Foto de perfil
            </h2>
            <p className="text-[12px] text-[#66736a] dark:text-[#a4b0a7]">Foto asociada a tu cuenta de acceso.</p>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#eef3ec] font-heading text-[24px] font-bold text-[#475467] dark:bg-[#1b3427] dark:text-[#a4b0a7]">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt="Foto de perfil" className="h-full w-full object-cover" />
                ) : (
                  user.initials
                )}
              </span>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-primary/40 bg-white px-3 py-2 text-[12px] font-bold text-primary hover:bg-primary hover:text-white dark:bg-card dark:text-[#78c895]">
                  <Camera size={14} /> {photoUpload.status === "optimizing" ? "Optimizando…" : photoUpload.status === "uploading" ? "Subiendo…" : "Cambiar foto"}
                  <input type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} className="sr-only" disabled={photoUpload.status !== "idle"} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void photoUpload.upload(file); event.currentTarget.value = ""; }} />
                </label>
                <p className="mt-1 text-[11px] text-[#66736a] dark:text-[#a4b0a7]">JPG, PNG o WebP; máximo 10 MB.</p>
              </div>
            </div>
            {photoError || photoUpload.error ? <p role="alert" className="mt-2 text-[12px] text-red-600">{photoError ?? photoUpload.error}</p> : null}
          </section>

          {/* Seguridad */}
          <section className="rounded-xl bg-[#eef7f0] p-5 dark:bg-[#1b3427]" aria-label="Seguridad de la cuenta">
            <h2 className="flex items-center gap-2 text-[13.5px] font-bold">
              <Lock size={15} className="text-primary dark:text-[#78c895]" />
              Seguridad de la cuenta
            </h2>
            <p className="mt-1 flex items-start gap-2 text-[12px] text-[#475467] dark:text-[#a4b0a7]">
              Gestiona tu contraseña y la seguridad de tu cuenta desde el sistema de autenticación compartida.
              <ShieldCheck size={40} className="shrink-0 text-primary/40" />
            </p>
            <a
              href="/recuperar-contrasena"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-white px-4 py-2 text-[12.5px] font-bold text-primary hover:bg-primary hover:text-white dark:bg-card dark:text-[#78c895]"
            >
              <KeyRound size={14} />
              Cambiar contraseña →
            </a>
            <p className="mt-3 text-[12px] text-[#475467] dark:text-[#a4b0a7]">
              La verificación en dos pasos es opcional para tu cuenta.
            </p>
            <Link
              href="/seguridad/dos-pasos"
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-white px-4 py-2 text-[12.5px] font-bold text-primary hover:bg-primary hover:text-white dark:bg-card dark:text-[#78c895]"
            >
              <ShieldCheck size={14} />
              Configurar o administrar verificación en dos pasos →
            </Link>
          </section>

          {/* Cerrar sesión */}
          <section className="rounded-xl bg-red-50 p-5" aria-label="Cerrar sesión">
            <h2 className="flex items-center gap-2 text-[13.5px] font-bold text-red-700">
              <LogOut size={15} />
              Cerrar sesión
            </h2>
            <p className="mt-1 text-[12px] text-[#475467] dark:text-[#a4b0a7]">
              ¿Deseas salir de tu cuenta? Podrás volver a iniciar sesión en cualquier momento.
            </p>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white py-2.5 text-[13px] font-bold text-red-600 hover:bg-red-600 hover:text-white dark:bg-card dark:text-red-400"
            >
              <LogOut size={15} />
              Cerrar sesión
            </button>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
