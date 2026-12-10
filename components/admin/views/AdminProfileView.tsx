"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Camera, KeyRound, LockKeyhole, Save, ShieldCheck, UserRound } from "lucide-react";

import { ACCEPTED_IMAGE_TYPES, useImageUpload } from "@/components/admin/ui/useImageUpload";
import { useSession } from "@/components/cuenta/SessionContext";
import { api } from "@/lib/http";

type Profile = { id: string; name: string; email: string; emailVerified: boolean; phoneNumber: string | null; image: string | null; role: "ADMIN" | "SUPERADMIN"; twoFactorEnabled: boolean; createdAt: string };
const inputClass = "mt-1.5 w-full rounded-lg border border-[#dce3da] bg-white px-3 py-2.5 text-sm outline-none focus:border-primary dark:border-border dark:bg-card";

export function AdminProfileView() {
  const { user: sessionUser } = useSession();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [message, setMessage] = useState("");
  const { data: profile, isLoading, error } = useQuery({ queryKey: ["admin", sessionUser?.id, "profile"], queryFn: () => api.get("admin/profile").json<Profile>(), enabled: Boolean(sessionUser), staleTime: 30_000 });
  useEffect(() => { if (profile) { setName(profile.name); setPhoneNumber(profile.phoneNumber ?? ""); } }, [profile]);
  const saveMutation = useMutation({ mutationFn: (data: Partial<Profile>) => api.put("admin/profile", { json: data }).json<Profile>(), onSuccess: (updated) => { queryClient.setQueryData(["admin", sessionUser?.id, "profile"], updated); setMessage("Cambios guardados."); } });
  const photoUpload = useImageUpload("profileImage", () => profile?.id ?? "", (url) => saveMutation.mutate({ image: url }));
  if (isLoading) return <p className="rounded-xl bg-white p-6 text-sm text-muted-foreground dark:bg-card">Cargando tu perfil…</p>;
  if (error || !profile) return <p role="alert" className="rounded-xl bg-white p-6 text-sm text-red-600 dark:bg-card">No pudimos cargar tu perfil. Actualiza la página para intentarlo de nuevo.</p>;
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
    <section className="rounded-xl bg-white p-5 shadow-sm dark:bg-card sm:p-6" aria-labelledby="profile-heading">
      <h2 id="profile-heading" className="flex items-center gap-2 font-heading text-lg font-bold"><UserRound size={19} className="text-primary" /> Datos personales</h2>
      <p className="mt-1 text-xs text-muted-foreground">Administra la información asociada a tu acceso al panel.</p>
      <form className="mt-5 space-y-4" onSubmit={(event) => { event.preventDefault(); setMessage(""); saveMutation.mutate({ name: name.trim(), phoneNumber: phoneNumber.trim() }); }}>
        <label className="block text-xs font-bold">Nombre completo<input autoComplete="name" required minLength={2} maxLength={160} className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="block text-xs font-bold">Correo electrónico<span className="relative block"><input type="email" readOnly className={`${inputClass} pr-36`} value={profile.email} /><span className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1 text-[11px] font-medium text-green-700"><BadgeCheck size={14} />{profile.emailVerified ? "Verificado" : "Pendiente"}</span></span></label>
        <label className="block text-xs font-bold">Teléfono<input type="tel" autoComplete="tel" maxLength={30} className={inputClass} value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} /></label>
        {saveMutation.error ? <p role="alert" className="text-xs text-red-600">No pudimos guardar los cambios. Inténtalo de nuevo.</p> : null}
        {message ? <p role="status" className="text-xs text-green-700">{message}</p> : null}
        <div className="flex justify-end"><button disabled={saveMutation.isPending} className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"><Save size={15} />{saveMutation.isPending ? "Guardando…" : "Guardar cambios"}</button></div>
      </form>
    </section>
    <div className="space-y-5">
      <section className="rounded-xl bg-white p-5 shadow-sm dark:bg-card" aria-labelledby="photo-heading">
        <h2 id="photo-heading" className="text-sm font-bold">Foto de perfil</h2><p className="mt-1 text-xs text-muted-foreground">La foto se mostrará junto a tu nombre en el panel.</p>
        <div className="mt-4 flex items-center gap-4"><span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f0ea] font-heading text-xl font-bold text-primary">{profile.image ? <Image src={profile.image} alt="Foto de perfil" fill sizes="80px" unoptimized className="object-cover" /> : initials}</span>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-primary/40 px-3 py-2 text-xs font-bold text-primary"><Camera size={14} />{photoUpload.status === "optimizing" ? "Optimizando…" : photoUpload.status === "uploading" ? "Subiendo…" : "Cambiar foto"}<input type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} className="sr-only" disabled={photoUpload.status !== "idle"} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void photoUpload.upload(file); event.currentTarget.value = ""; }} /></label>
        </div>{photoUpload.error ? <p role="alert" className="mt-2 text-xs text-red-600">{photoUpload.error}</p> : null}
      </section>
      <section className="rounded-xl bg-[#eef7f0] p-5 dark:bg-[#1b3427]" aria-labelledby="security-heading">
        <h2 id="security-heading" className="flex items-center gap-2 text-sm font-bold"><LockKeyhole size={16} className="text-primary" />Seguridad</h2>
        <p className="mt-2 text-xs text-muted-foreground">{profile.role === "SUPERADMIN" ? "Superadministrador" : "Administrador"} · Verificación en dos pasos {profile.twoFactorEnabled ? "activa" : "inactiva"}.</p>
        <Link href="/recuperar-contrasena" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-white px-3 py-2 text-xs font-bold text-primary dark:bg-card"><KeyRound size={14} />Cambiar contraseña</Link>
        <p className="mt-3 flex items-center gap-2 text-xs"><ShieldCheck size={15} /> La verificación en dos pasos es obligatoria para entrar al panel.</p>
      </section>
    </div>
  </div>;
}
