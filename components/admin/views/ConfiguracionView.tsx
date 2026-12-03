"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, Check, CreditCard, Monitor, Moon, Save, Settings2, ShieldCheck, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { AdminCard, AdminSwitch, adminInput, type AdminBase } from "@/components/admin";
import type { StoreSettings } from "@/components/admin/data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DEFAULT_STORE_SETTINGS } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";

const THEME_OPTIONS = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
] as const;

const noopSubscribe = () => () => {};

export function ConfiguracionView({ base }: { base: AdminBase }) {
  void base;
  const { settings, saveSettings, isLoading } = useAdminSite();
  const { theme, setTheme } = useTheme();
  // El tema guardado solo existe en el cliente (localStorage): hasta hidratar no
  // se marca ninguna opción para que el HTML coincida con el del servidor.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const activeTheme = hydrated ? theme : undefined;
  const [form, setForm] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const set = (k: keyof StoreSettings, v: string | number | null) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Object.values(form.paymentMethods).some(Boolean)) {
      toast.error("Deja habilitado al menos un método de pago");
      return;
    }
    setSaving(true);
    try {
      await saveSettings(form);
      setSaved(true);
      toast.success("Configuración guardada");
      window.setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la configuración");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <AdminCard title="Datos comerciales">
          <div className="space-y-3">
            <label className="block text-[12.5px] font-bold">
              Nombre comercial
              <input value={form.storeName} onChange={(e) => set("storeName", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[12.5px] font-bold">
                Correo empresarial
                <input value={form.email} onChange={(e) => set("email", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Teléfono / WhatsApp
                <input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
            </div>
            <label className="block text-[12.5px] font-bold">
              RUC emisor
              <input value={form.ruc} onChange={(e) => set("ruc", e.target.value)} maxLength={11} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold">
              Razón social
              <input value={form.legalName} onChange={(e) => set("legalName", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[12.5px] font-bold">
                Serie boleta
                <input value={form.boletaSeries} onChange={(e) => set("boletaSeries", e.target.value.toUpperCase())} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Serie factura
                <input value={form.facturaSeries} onChange={(e) => set("facturaSeries", e.target.value.toUpperCase())} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
            </div>
            <label className="block text-[12.5px] font-bold">
              Dirección
              <input value={form.address} onChange={(e) => set("address", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold">
              Moneda
              <input value="PEN (S/)" disabled className={`${adminInput} mt-1.5 opacity-60 font-normal`} />
            </label>
            <p className="text-[12px] text-[#66736a] dark:text-gray-300">El flete está incluido en el precio de cada artículo: el checkout no cobra envío.</p>
          </div>
        </AdminCard>

        <AdminCard title="Medios de pago">
          <p className="flex items-center gap-1.5 text-[12px] text-[#66736a] dark:text-gray-300">
            <CreditCard size={13} /> Solo SUPERADMIN modifica credenciales.
          </p>
          <div className="mt-3 space-y-3">
            {([
              ["yape", "Yape"],
              ["transferencia", "Transferencia bancaria"],
              ["tarjeta", "Tarjeta con Culqi"],
            ] as const).map(([id, label]) => (
              <div key={id} className="flex items-center justify-between gap-3 rounded-lg bg-[#faf8f1] px-3 py-2.5 dark:bg-muted">
                <span className="text-[12.5px] font-bold">{label}</span>
                <AdminSwitch checked={form.paymentMethods[id]} onChange={() => setForm((current) => ({ ...current, paymentMethods: { ...current.paymentMethods, [id]: !current.paymentMethods[id] } }))} label={`Activar ${label}`} />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[12.5px] font-bold">
                Número Yape
                <input value={form.yapeNumber} onChange={(e) => set("yapeNumber", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Titular de Yape
                <input value={form.yapeHolder} onChange={(e) => set("yapeHolder", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
            </div>
            <label className="block text-[12.5px] font-bold">
              Cuenta transferencia (BCP)
              <input value={form.bcpAccount} onChange={(e) => set("bcpAccount", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold">
              Instrucciones de pago
              <textarea value={form.paymentInstructions} onChange={(e) => set("paymentInstructions", e.target.value)} rows={2} className={`${adminInput} mt-1.5 resize-none font-normal`} />
            </label>
          </div>
        </AdminCard>

        <AdminCard title="Notificaciones del sistema">
          <div className="space-y-3">
            {([
              ["orders", "Avisos de nuevos pedidos"],
              ["payments", "Avisos de cambios de estado de pago"],
              ["stock", "Alertas de stock bajo"],
            ] as const).map(([id, label]) => (
              <div key={id} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[12.5px] font-bold">
                  <Bell size={14} className="text-primary" /> {label}
                </span>
                <AdminSwitch checked={form.mailAlerts[id]} onChange={() => setForm((current) => ({ ...current, mailAlerts: { ...current.mailAlerts, [id]: !current.mailAlerts[id] } }))} label={label} />
              </div>
            ))}
            <label className="block text-[12.5px] font-bold">
              Correo remitente
              <input type="email" value={form.notificationEmail} onChange={(e) => set("notificationEmail", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
          </div>
        </AdminCard>

        <AdminCard title="Seguridad y roles">
          <ul className="space-y-2 text-[12.5px] text-[#475467] dark:text-gray-300">
            <li className="flex items-center gap-2"><ShieldCheck size={14} className="text-primary" /> 3 roles: Superadmin, Staff, Cliente.</li>
            <li className="flex items-center gap-2"><ShieldCheck size={14} className="text-primary" /> ADMIN sin acceso a Usuarios, Configuración, Auditoría y Roles.</li>
            <li className="flex items-center gap-2"><ShieldCheck size={14} className="text-primary" /> Sesiones y accesos se revocan desde Personal.</li>
            <li className="flex items-center gap-2"><Settings2 size={14} className="text-primary" /> Auditoría registra quién hizo cada cambio.</li>
          </ul>
        </AdminCard>

        <AdminCard title="Apariencia">
          <p className="mb-4 text-[12px] text-[#66736a] dark:text-gray-300">Elige el tema del panel de administración.</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema de la interfaz">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={activeTheme === value}
                onClick={() => setTheme(value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border-2 px-3 py-3.5 text-[12px] font-bold transition-all duration-200",
                  activeTheme === value
                    ? "border-primary bg-primary/5 text-primary dark:border-[#78c895] dark:bg-[#78c895]/10 dark:text-[#78c895]"
                    : "border-[#e5e8e3] text-[#66736a] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#a4b0a7] hover:border-primary/40 hover:text-primary dark:hover:border-[#78c895] dark:hover:text-[#78c895]"
                )}
              >
                <Icon size={20} />
                {label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-[#929b94] dark:text-gray-400">
            El tema oscuro aplica a todo el panel. La tienda pública siempre aparece en modo claro.
          </p>
        </AdminCard>
      </div>

      {isLoading ? <p className="text-sm text-[#66736a]">Cargando configuración guardada…</p> : null}
      <button type="submit" disabled={isLoading || saving} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50">
        {saved ? <Check size={15} /> : <Save size={15} />}
        {saving ? "Guardando…" : saved ? "¡Guardado!" : "Guardar configuración"}
      </button>
    </form>
  );
}
