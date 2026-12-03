"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { AdminCard } from "@/components/admin";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
] as const;

const noopSubscribe = () => () => {};

export function AppearanceCard(): React.JSX.Element {
  const { theme, setTheme } = useTheme();
  // El tema guardado solo existe en el cliente (localStorage): hasta hidratar no
  // se marca ninguna opción para que el HTML coincida con el del servidor.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const activeTheme = hydrated ? theme : undefined;

  return (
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
  );
}
