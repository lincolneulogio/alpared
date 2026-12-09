"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { PrimaryButton } from "@/components/admin";
import { ContenidoAboutTab } from "./site/ContenidoAboutTab";
import { ContenidoContactTab } from "./site/ContenidoContactTab";
import { ContenidoHomeTab } from "./site/ContenidoHomeTab";
import { PillTabs } from "./site/PillTabs";
import { useContentForm } from "./site/useContentForm";

type ContentTab = "inicio" | "institucional" | "contacto";

const TABS = [
  { id: "inicio", label: "Página de inicio" },
  { id: "institucional", label: "Institucional" },
  { id: "contacto", label: "Contacto y redes" },
] as const;

export function ContenidoView(): React.JSX.Element {
  const state = useContentForm();
  const [tab, setTab] = useState<ContentTab>("inicio");
  const { saved, saving, isLoading } = state;

  return (
    <form noValidate onSubmit={state.save} className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <PillTabs
          items={TABS}
          value={tab}
          onChange={setTab}
          ariaLabel="Secciones de contenido"
          className="dark:border dark:border-[#304036] dark:bg-[#17211a]"
          tabClassName="px-4"
        />
        <button type="submit" disabled={isLoading || saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-[12.5px] font-bold text-white hover:bg-primary-hover disabled:opacity-50">
          {saved ? <Check size={14} /> : null}
          {saved ? "¡Guardado!" : "Guardar cambios"}
        </button>
      </div>

      {tab === "inicio" ? <ContenidoHomeTab state={state} /> : null}
      {tab === "institucional" ? <ContenidoAboutTab state={state} /> : null}
      {tab === "contacto" ? <ContenidoContactTab state={state} /> : null}

      <PrimaryButton type="submit" className="w-full sm:w-auto">
        {saved ? <Check size={15} /> : null}
        {saving ? "Guardando…" : saved ? "¡Contenido guardado!" : "Guardar todo el contenido"}
      </PrimaryButton>
    </form>
  );
}
