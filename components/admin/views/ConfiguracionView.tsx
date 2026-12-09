"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { StoreSettings } from "@/components/admin/data";
import { DEFAULT_STORE_SETTINGS } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import { AppearanceCard } from "./system/AppearanceCard";
import { BusinessDataCard } from "./system/BusinessDataCard";
import { NotificationsCard } from "./system/NotificationsCard";
import { PaymentMethodsCard } from "./system/PaymentMethodsCard";
import { SaveStateButton } from "./system/SaveStateButton";
import { SecurityCard } from "./system/SecurityCard";
import type { SettingsFieldSetter } from "./system/settingsCardTypes";
import { useSavedFlash } from "./system/useSavedFlash";
import { useToastAction } from "./system/useToastAction";

export function ConfiguracionView(): React.JSX.Element {
  const { settings, saveSettings, isLoading } = useAdminSite();
  const [form, setForm] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const { saved, flash } = useSavedFlash();
  const { busy: saving, run } = useToastAction();

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const set: SettingsFieldSetter = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Object.values(form.paymentMethods).some(Boolean)) {
      toast.error("Deja habilitado al menos un método de pago");
      return;
    }
    if (await run(() => saveSettings(form), "Configuración guardada", "No se pudo guardar la configuración")) flash();
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <BusinessDataCard form={form} set={set} />
        <PaymentMethodsCard form={form} set={set} setForm={setForm} />
        <NotificationsCard form={form} set={set} setForm={setForm} />
        <SecurityCard />
        <AppearanceCard />
      </div>

      {isLoading ? <p className="text-sm text-[#66736a]">Cargando configuración guardada…</p> : null}
      <SaveStateButton type="submit" disabled={isLoading || saving} saving={saving} saved={saved} label="Guardar configuración" className="px-6" />
    </form>
  );
}
