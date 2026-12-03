import { ChevronDown } from "lucide-react";

interface FilterSelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Record<T, string>;
}

/** Select de filtro con el estilo estándar de las barras de filtros del panel. */
export function FilterSelect<T extends string>({ label, value, onChange, options }: FilterSelectProps<T>) {
  return (
    <span className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        aria-label={label}
        className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
      >
        {(Object.keys(options) as T[]).map((key) => (
          <option key={key} value={key}>{options[key]}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
    </span>
  );
}
