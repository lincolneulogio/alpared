"use client";

import { AlertTriangle, ClipboardList, Package, Shapes } from "lucide-react";

import { CommandGroup, CommandItem, CommandSeparator } from "@/components/ui/command";
import { adminHref } from "@/lib/admin/navigation";
import { formatPEN } from "@/lib/currency";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import type { CategoryQuickItem, ProductQuickItem } from "./usePaletteData";

type Go = (href: string) => void;

const badge = "flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#eef0ec] text-primary dark:bg-[#1a2b20] dark:text-[#78c895]";
const muted = "text-xs text-[#66736a] dark:text-[#a4b0a7]";
const price = "text-xs font-bold text-primary dark:text-[#78c895]";

function statusClass(status: string): string {
  if (status === "confirmado" || status === "entregado") return "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300";
  if (status === "pendiente") return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
  return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
}

export function OrderResults({ orders, go }: { orders: AccountOrder[]; go: Go }) {
  if (orders.length === 0) return null;
  return (
    <>
      <CommandSeparator />
      <CommandGroup heading="Pedidos">
        {orders.map((order) => (
          <CommandItem
            key={order.id}
            value={`${order.number} ${order.buyerName} ${order.status} ${order.id} pedido`}
            onSelect={() => go(`${adminHref("/pedidos")}?q=${encodeURIComponent(order.number)}`)}
          >
            <div className={badge}><ClipboardList className="h-3.5 w-3.5" /></div>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <div className="truncate">
                <span className="font-bold text-[#17251c] dark:text-white">{order.number}</span>
                <span className={cn("ml-2", muted)}>{order.buyerName}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold capitalize", statusClass(order.status))}>{order.status}</span>
                <span className={price}>{formatPEN(order.total)}</span>
              </div>
            </div>
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}

export function ProductResults({ products, go }: { products: ProductQuickItem[]; go: Go }) {
  if (products.length === 0) return null;
  return (
    <>
      <CommandSeparator />
      <CommandGroup heading="Catálogo">
        {products.map((product) => (
          <CommandItem
            key={product.id}
            value={`${product.name} ${product.categoryName} ${product.type} artículo ejemplar producto`}
            onSelect={() => go(adminHref(`/catalogo/${product.id}`))}
          >
            <div className={badge}><Package className="h-3.5 w-3.5" /></div>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <div className="truncate">
                <span className="font-semibold text-[#17251c] dark:text-white">{product.name}</span>
                <span className={cn("ml-2", muted)}>({product.categoryName})</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {product.stock <= 5 ? (
                  <span className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    Stock: {product.stock}
                  </span>
                ) : (
                  <span className="text-[11px] text-[#66736a] dark:text-[#a4b0a7]">Stock: {product.stock}</span>
                )}
                <span className={price}>{formatPEN(product.priceCents / 100)}</span>
              </div>
            </div>
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}

export function CategoryResults({ categories, go }: { categories: CategoryQuickItem[]; go: Go }) {
  if (categories.length === 0) return null;
  return (
    <>
      <CommandSeparator />
      <CommandGroup heading="Categorías">
        {categories.map((category) => (
          <CommandItem key={category.id} value={`${category.name} categoria`} onSelect={() => go(adminHref("/categorias"))}>
            <Shapes className="mr-2 h-4 w-4 text-primary" />
            <span>{category.name}</span>
            <span className={cn("ml-auto", muted)}>Ver categorías</span>
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}

export function LowStockResults({ products, go }: { products: ProductQuickItem[]; go: Go }) {
  if (products.length === 0) return null;
  return (
    <>
      <CommandSeparator />
      <CommandGroup heading="Alertas de Inventario (Stock Bajo)">
        {products.map((product) => (
          <CommandItem key={`low-${product.id}`} value={`stock critico bajo ${product.name}`} onSelect={() => go(adminHref("/inventario"))}>
            <AlertTriangle className="mr-2 h-4 w-4 text-amber-600" />
            <span className="truncate">{product.name}</span>
            <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
              Solo {product.stock} unid.
            </span>
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}
