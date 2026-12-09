import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { formatPEN } from "@/lib/currency";
import { adminHref } from "@/lib/admin/navigation";
import { PRODUCT_TYPE_LABELS } from "@/lib/catalog/product-types";
import type { Product } from "./types";

const iconAction =
  "rounded-md p-2 text-[#66736a] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-[#a4b0a7] dark:hover:bg-[#29382e] dark:hover:text-[#e8efe9]";
const toggleBase =
  "min-w-24 rounded-lg border px-3 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const toggleOff =
  "border-[#dce3da] text-[#475467] hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-[#45564a] dark:text-[#e8efe9] dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300";
const toggleOn =
  "border-[#dce3da] text-[#475467] hover:border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-[#45564a] dark:text-[#e8efe9] dark:hover:border-green-800 dark:hover:bg-green-950/40 dark:hover:text-green-300";
const columns = ["Artículo", "Categoría", "Precio", "Tipo", "Estado", "Acciones"];

type ProductTableProps = {
  products: Product[];
  busy: boolean;
  onEdit: (product: Product) => void;
  onToggle: (product: Product) => void;
  onDelete: (product: Product) => void;
};

export function ProductTable({ products, busy, onEdit, onToggle, onDelete }: ProductTableProps) {
  return (
    <table className="w-full min-w-[760px] text-left text-[12.5px]">
      <thead>
        <tr className="text-[#66736a] dark:text-[#a4b0a7]">
          {columns.map((label) => (
            <th key={label} scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-[#1d2921]">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#eef0ec] dark:divide-[#304036]">
        {products.map((product) => {
          const detailHref = `${adminHref("/catalogo")}/${encodeURIComponent(product.id)}`;
          return (
            <tr key={product.id} className={!product.isActive ? "opacity-60" : ""}>
              <td className="px-3 py-3">
                <Link href={detailHref} className="block font-bold text-primary hover:underline">
                  {product.name}
                </Link>
                <span className="text-[11px] text-[#929b94]">{product.id}</span>
              </td>
              <td className="px-3 py-3">{product.categoryName}</td>
              <td className="px-3 py-3">
                {formatPEN(product.priceCents / 100)}
                {product.unit ? ` ${product.unit}` : ""}
              </td>
              <td className="px-3 py-3">{PRODUCT_TYPE_LABELS[product.type]}</td>
              <td className="px-3 py-3">
                <span className={product.isActive ? "font-semibold text-green-700" : "font-semibold text-[#66736a]"}>
                  {product.isActive ? "Activo" : "Inactivo"}
                </span>
              </td>
              <td className="px-3 py-3">
                <div className="flex justify-end gap-2">
                  <Link href={detailHref} className={iconAction} aria-label={`Ver ${product.name}`} title="Ver ficha">
                    <Eye size={15} />
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onEdit(product)}
                    className={iconAction}
                    aria-label={`Editar ${product.name}`}
                    title="Editar"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onToggle(product)}
                    className={`${toggleBase} ${product.isActive ? toggleOff : toggleOn}`}
                  >
                    {product.isActive ? "Desactivar" : "Activar"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete(product)}
                    className={`${iconAction} hover:!bg-red-50 hover:!text-red-700 dark:hover:!bg-red-950/40 dark:hover:!text-red-300`}
                    aria-label={`Eliminar ${product.name}`}
                    title="Eliminar"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
