import { Check, Save } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  saving: boolean;
  saved: boolean;
  label: string;
};

/** Botón de guardado con estados "Guardando…" y "¡Guardado!". */
export function SaveStateButton({ saving, saved, label, className, ...props }: Props): React.JSX.Element {
  return (
    <button
      {...props}
      className={cn("inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50", className)}
    >
      {saved ? <Check size={15} /> : <Save size={15} />}
      {saving ? "Guardando…" : saved ? "¡Guardado!" : label}
    </button>
  );
}
