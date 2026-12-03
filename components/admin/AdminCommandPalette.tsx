"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowRight, ClipboardList, ExternalLink, Moon, Plus, Shapes, Sun, Warehouse, type LucideIcon } from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { adminHref } from "@/lib/admin/navigation";
import { useAdminAccess } from "./AdminAccessProvider";
import { CategoryResults, LowStockResults, OrderResults, ProductResults } from "./command-palette/PaletteResults";
import { usePaletteData } from "./command-palette/usePaletteData";
import { useVisibleAdminSections } from "./useAdminNavigation";

interface QuickAction {
  label: string;
  href: string;
  icon: LucideIcon;
  shortcut: string;
  allowed: boolean;
}

const kbd = "rounded bg-white px-1 py-0.5 font-bold shadow-xs dark:bg-[#111a14]";

export function AdminCommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { can } = useAdminAccess();
  const sections = useVisibleAdminSections();
  const { orders, products, categories, lowStock } = usePaletteData(open);

  // Atajo de teclado global: Cmd + K / Ctrl + K
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const run = useCallback((action: () => void) => {
    onOpenChange(false);
    action();
  }, [onOpenChange]);
  const go = useCallback((href: string) => run(() => router.push(href)), [run, router]);

  // Los artículos se crean desde la ficha de un proveedor y se guardan en el catálogo.
  const quickActions: QuickAction[] = [
    { label: "Ver todos los pedidos", href: adminHref("/pedidos"), icon: ClipboardList, shortcut: "G P", allowed: can({ module: "orders" }) },
    { label: "Crear nuevo artículo", href: adminHref("/proveedores"), icon: Plus, shortcut: "N P", allowed: can({ module: "suppliers" }) && can({ module: "products" }) },
    { label: "Crear nueva categoría", href: `${adminHref("/categorias")}?action=new`, icon: Shapes, shortcut: "N C", allowed: can({ module: "categories" }) },
    { label: "Revisar inventario y alertas de stock", href: adminHref("/inventario"), icon: Warehouse, shortcut: "G I", allowed: can({ module: "inventory" }) },
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} label="Paleta de Comandos de AlpaRed">
      <CommandInput placeholder="Escribe un pedido (#AR-...), artículo, sección o acción rápida..." />
      <CommandList>
        <CommandEmpty>No se encontraron resultados en el panel.</CommandEmpty>

        <CommandGroup heading="Acciones Rápidas">
          {quickActions.filter((action) => action.allowed).map(({ label, href, icon: Icon, shortcut }) => (
            <CommandItem key={label} onSelect={() => go(href)}>
              <Icon className="mr-2 h-4 w-4 text-primary" />
              <span>{label}</span>
              <CommandShortcut>{shortcut}</CommandShortcut>
            </CommandItem>
          ))}
          <CommandItem onSelect={() => run(() => setTheme(isDark ? "light" : "dark"))}>
            {isDark ? <Sun className="mr-2 h-4 w-4 text-amber-500" /> : <Moon className="mr-2 h-4 w-4 text-indigo-500" />}
            <span>Cambiar a modo {isDark ? "claro" : "oscuro"}</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => window.open("/", "_blank"))}>
            <ExternalLink className="mr-2 h-4 w-4 text-[#66736a]" />
            <span>Ver tienda pública en nueva pestaña</span>
          </CommandItem>
        </CommandGroup>

        <OrderResults orders={orders} go={go} />
        <ProductResults products={products} go={go} />
        <CategoryResults categories={categories} go={go} />
        <LowStockResults products={lowStock} go={go} />

        <CommandSeparator />
        <CommandGroup heading="Módulos y Navegación">
          {sections.flatMap((section) => section.routes).map(({ label, path, icon: Icon }) => (
            <CommandItem key={path} value={`${label} ${path} modulo seccion navegacion`} onSelect={() => go(adminHref(path))}>
              <Icon className="mr-2 h-4 w-4 text-[#66736a] dark:text-[#a4b0a7]" />
              <span>{label}</span>
              <ArrowRight className="ml-auto h-3 w-3 text-[#929b94] opacity-50" />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>

      <div className="flex items-center justify-between border-t border-[#eef0ec] bg-[#f8faf6] px-4 py-2 text-[11px] text-[#66736a] dark:border-[#26362b] dark:bg-[#16221a] dark:text-[#a4b0a7]">
        <div className="flex items-center gap-2">
          <span>Usa <kbd className={kbd}>↑</kbd> <kbd className={kbd}>↓</kbd> para navegar</span>
          <span>•</span>
          <span><kbd className={kbd}>Enter</kbd> para saltar</span>
        </div>
        <div><kbd className={kbd}>ESC</kbd> para cerrar</div>
      </div>
    </CommandDialog>
  );
}
