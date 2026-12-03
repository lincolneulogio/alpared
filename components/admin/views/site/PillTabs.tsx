import { cn } from "@/lib/utils";

type TabItem<Id extends string> = { id: Id; label: React.ReactNode };

type Props<Id extends string> = {
  items: readonly TabItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  ariaLabel: string;
  /** Clases del contenedor (fondo, borde y envoltura). */
  className: string;
  /** Padding horizontal de cada pestaña. */
  tabClassName: string;
};

export function PillTabs<Id extends string>({ items, value, onChange, ariaLabel, className, tabClassName }: Props<Id>): React.JSX.Element {
  return (
    <div className={cn("flex gap-1 rounded-lg bg-white p-1 shadow-sm", className)} role="tablist" aria-label={ariaLabel}>
      {items.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={cn(
            "rounded-md py-1.5 text-[12.5px] font-bold transition-colors",
            tabClassName,
            value === id ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-muted-foreground dark:hover:text-[#78c895]",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
