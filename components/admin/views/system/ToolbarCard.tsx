import { cn } from "@/lib/utils";

/** Tarjeta blanca de filtros/búsqueda; `className` aporta la rejilla. */
export function ToolbarCard({ className, children }: { className?: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className={cn("rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]", className)}>
      {children}
    </div>
  );
}
