import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import { formatPEN } from "@/components/cart/CartContext";
import { StatusBadge } from "@/components/cuenta";
import { adminHref } from "@/lib/admin/navigation";
import type { AccountOrder } from "@/lib/store/account-store";

export const ORDER_COLUMNS: ColumnDef<AccountOrder>[] = [
  {
    accessorKey: "id",
    header: "Pedido",
    cell: ({ row }) => <span className="whitespace-nowrap">{row.original.number}</span>,
  },
  {
    accessorKey: "buyerName",
    header: "Cliente",
    cell: ({ row }) => row.original.buyerName,
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => <span className="whitespace-nowrap">{formatPEN(row.original.total)}</span>,
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "cambiar",
    header: "Cambiar estado",
    enableSorting: false,
    cell: ({ row }) => <OrderStatusSelect order={row.original} />,
  },
  {
    id: "detalle",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <Link
        href={`${adminHref("/pedidos")}/${row.original.id}`}
        aria-label={`Ver pedido ${row.original.number}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5e3d8] bg-[#f3f7f3] px-3 py-2 text-[12px] font-bold text-[#164b2d] hover:bg-[#e8f0ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:border-[#355642] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#243f2f]"
      >
        Ver pedido <ArrowRight size={14} />
      </Link>
    ),
  },
];
