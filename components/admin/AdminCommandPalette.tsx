"use client";

import { useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  ExternalLink,
  Moon,
  Package,
  Plus,
  Shapes,
  Sun,
  Warehouse,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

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
import { ADMIN_MENU, type AdminMenuItem } from "./data";
import { useAccountOrders } from "@/lib/store/account-store";
import { useSession } from "@/components/cuenta/SessionContext";
import { formatPEN } from "@/lib/currency";
import type { AdminBase } from "./AdminShell";

interface ProductQuickItem {
  id: string;
  name: string;
  categoryName: string;
  priceCents: number;
  stock: number;
  type: string;
}

interface CategoryQuickItem {
  id: string;
  name: string;
  slug: string;
}

export function AdminCommandPalette({
  base,
  open,
  onOpenChange,
}: {
  base: AdminBase;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { role } = useSession();

  // Atajo de teclado global: Cmd + K / Ctrl + K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  // Carga de pedidos recientes
  const { orders = [] } = useAccountOrders({ enabled: open });

  // Carga de artículos del catálogo
  const { data: products = [] } = useQuery<ProductQuickItem[]>({
    queryKey: ["admin", "catalog", "products", "quick"],
    queryFn: async () => {
      const res = await fetch("/api/admin/catalog/products", { cache: "no-store" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open,
    staleTime: 60_000,
  });

  // Carga de categorías
  const { data: categories = [] } = useQuery<CategoryQuickItem[]>({
    queryKey: ["admin", "catalog", "categories", "quick"],
    queryFn: async () => {
      const res = await fetch("/api/admin/catalog/categories", { cache: "no-store" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open,
    staleTime: 120_000,
  });

  const runCommand = useCallback(
    (action: () => void) => {
      onOpenChange(false);
      action();
    },
    [onOpenChange]
  );

  // Módulos accesibles según el rol del usuario
  const accessibleModules = useMemo(() => {
    const items: AdminMenuItem[] = [];
    for (const section of ADMIN_MENU) {
      for (const item of section.items) {
        if (!role || item.roles.includes(role)) {
          items.push(item);
        }
      }
    }
    return items;
  }, [role]);

  // Artículos con stock bajo (crítico)
  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.stock <= 5);
  }, [products]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} label="Paleta de Comandos de AlpaRed">
      <CommandInput placeholder="Escribe un pedido (#AR-...), artículo, sección o acción rápida..." />
      <CommandList>
        <CommandEmpty>No se encontraron resultados en el panel.</CommandEmpty>

        {/* 1. Acciones Rápidas */}
        <CommandGroup heading="Acciones Rápidas">
          <CommandItem
            onSelect={() =>
              runCommand(() => router.push(`${base}/pedidos`))
            }
          >
            <ClipboardList className="mr-2 h-4 w-4 text-primary" />
            <span>Ver todos los pedidos</span>
            <CommandShortcut>G P</CommandShortcut>
          </CommandItem>

          <CommandItem
            onSelect={() =>
              runCommand(() => router.push(`${base}/proveedores`))
            }
          >
            <Plus className="mr-2 h-4 w-4 text-primary" />
            <span>Crear nuevo artículo</span>
            <CommandShortcut>N P</CommandShortcut>
          </CommandItem>

          <CommandItem
            onSelect={() =>
              runCommand(() => router.push(`${base}/categorias?action=new`))
            }
          >
            <Shapes className="mr-2 h-4 w-4 text-primary" />
            <span>Crear nueva categoría</span>
            <CommandShortcut>N C</CommandShortcut>
          </CommandItem>

          <CommandItem
            onSelect={() =>
              runCommand(() => router.push(`${base}/inventario`))
            }
          >
            <Warehouse className="mr-2 h-4 w-4 text-primary" />
            <span>Revisar inventario y alertas de stock</span>
            <CommandShortcut>G I</CommandShortcut>
          </CommandItem>

          <CommandItem
            onSelect={() =>
              runCommand(() => setTheme(isDark ? "light" : "dark"))
            }
          >
            {isDark ? (
              <Sun className="mr-2 h-4 w-4 text-amber-500" />
            ) : (
              <Moon className="mr-2 h-4 w-4 text-indigo-500" />
            )}
            <span>Cambiar a modo {isDark ? "claro" : "oscuro"}</span>
          </CommandItem>

          <CommandItem
            onSelect={() =>
              runCommand(() => window.open("/", "_blank"))
            }
          >
            <ExternalLink className="mr-2 h-4 w-4 text-[#66736a]" />
            <span>Ver tienda pública en nueva pestaña</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* 2. Pedidos directos */}
        {orders.length > 0 ? (
          <CommandGroup heading="Pedidos">
            {orders.slice(0, 10).map((order) => (
              <CommandItem
                key={order.id}
                value={`${order.number} ${order.buyerName} ${order.status} ${order.id} pedido`}
                onSelect={() =>
                  runCommand(() =>
                    router.push(`${base}/pedidos?q=${encodeURIComponent(order.number)}`)
                  )
                }
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#eef0ec] text-primary dark:bg-[#1a2b20] dark:text-[#78c895]">
                  <ClipboardList className="h-3.5 w-3.5" />
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="font-bold text-[#17251c] dark:text-white">
                      {order.number}
                    </span>
                    <span className="ml-2 text-xs text-[#66736a] dark:text-[#a4b0a7]">
                      {order.buyerName}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                        order.status === "confirmado" || order.status === "entregado"
                          ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                          : order.status === "pendiente"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-xs font-bold text-primary dark:text-[#78c895]">
                      {formatPEN(order.total)}
                    </span>
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        <CommandSeparator />

        {/* 3. Artículos del catálogo */}
        {products.length > 0 ? (
          <CommandGroup heading="Catálogo">
            {products.slice(0, 12).map((product) => (
              <CommandItem
                key={product.id}
                value={`${product.name} ${product.categoryName} ${product.type} artículo ejemplar producto`}
                onSelect={() =>
                  runCommand(() => router.push(`${base}/catalogo/${product.id}`))
                }
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#eef0ec] text-primary dark:bg-[#1a2b20] dark:text-[#78c895]">
                  <Package className="h-3.5 w-3.5" />
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="font-semibold text-[#17251c] dark:text-white">
                      {product.name}
                    </span>
                    <span className="ml-2 text-xs text-[#66736a] dark:text-[#a4b0a7]">
                      ({product.categoryName})
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {product.stock <= 5 ? (
                      <span className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Stock: {product.stock}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#66736a] dark:text-[#a4b0a7]">
                        Stock: {product.stock}
                      </span>
                    )}
                    <span className="text-xs font-bold text-primary dark:text-[#78c895]">
                      {formatPEN(product.priceCents / 100)}
                    </span>
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {/* 4. Categorías */}
        {categories.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Categorías">
              {categories.map((cat) => (
                <CommandItem
                  key={cat.id}
                  value={`${cat.name} categoria`}
                  onSelect={() =>
                    runCommand(() => router.push(`${base}/categorias`))
                  }
                >
                  <Shapes className="mr-2 h-4 w-4 text-primary" />
                  <span>{cat.name}</span>
                  <span className="ml-auto text-xs text-[#66736a] dark:text-[#a4b0a7]">
                    Ver en catálogo
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}

        {/* 5. Alertas de Stock Bajo si existen */}
        {lowStockProducts.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Alertas de Inventario (Stock Bajo)">
              {lowStockProducts.slice(0, 5).map((prod) => (
                <CommandItem
                  key={`low-${prod.id}`}
                  value={`stock critico bajo ${prod.name}`}
                  onSelect={() =>
                    runCommand(() => router.push(`${base}/inventario`))
                  }
                >
                  <AlertTriangle className="mr-2 h-4 w-4 text-amber-600" />
                  <span className="truncate">{prod.name}</span>
                  <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    Solo {prod.stock} unid.
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}

        <CommandSeparator />

        {/* 6. Módulos y Secciones del Panel */}
        <CommandGroup heading="Módulos y Navegación">
          {accessibleModules.map(({ label, path, icon: Icon }) => (
            <CommandItem
              key={path + label}
              value={`${label} ${path} modulo seccion navegacion`}
              onSelect={() =>
                runCommand(() => router.push(`${base}${path}`))
              }
            >
              <Icon className="mr-2 h-4 w-4 text-[#66736a] dark:text-[#a4b0a7]" />
              <span>{label}</span>
              <ArrowRight className="ml-auto h-3 w-3 text-[#929b94] opacity-50" />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>

      <div className="flex items-center justify-between border-t border-[#eef0ec] bg-[#f8faf6] px-4 py-2 text-[11px] text-[#66736a] dark:border-[#26362b] dark:bg-[#16221a] dark:text-[#a4b0a7]">
        <div className="flex items-center gap-2">
          <span>Usa <kbd className="rounded bg-white px-1 py-0.5 font-bold shadow-xs dark:bg-[#111a14]">↑</kbd> <kbd className="rounded bg-white px-1 py-0.5 font-bold shadow-xs dark:bg-[#111a14]">↓</kbd> para navegar</span>
          <span>•</span>
          <span><kbd className="rounded bg-white px-1 py-0.5 font-bold shadow-xs dark:bg-[#111a14]">Enter</kbd> para saltar</span>
        </div>
        <div>
          <kbd className="rounded bg-white px-1.5 py-0.5 font-bold shadow-xs dark:bg-[#111a14]">ESC</kbd> para cerrar
        </div>
      </div>
    </CommandDialog>
  );
}
