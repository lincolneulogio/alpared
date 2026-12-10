import { adminInput } from "@/components/admin";
import type { Category, Supplier } from "../types";
import { Field as FormField } from "@/components/admin/ui/fields";
import type { DraftSetter, ProductDraft } from "./productDraft";

type InfoStepProps = {
  draft: ProductDraft;
  set: DraftSetter;
  noun: string;
  categories: Category[];
  suppliers: Supplier[];
  currentCategoryId?: string;
};

export function InfoStep({ draft, set, noun, categories, suppliers, currentCategoryId }: InfoStepProps) {
  const availableCategories =
    categories.length > 0 ? categories.filter((c) => c.isActive || c.id === currentCategoryId) : categories;

  return (
    <div className="space-y-4">
      <FormField
        label="Nombre *"
        hint={`Cómo aparecerá el ${noun} en la tienda. Usa un nombre claro que el cliente reconozca, por ejemplo la especie y la raza.`}
      >
        <input maxLength={160} value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej. Camélido Huacaya" className={`${adminInput} mt-2`} />
      </FormField>
      <FormField
        label="Descripción *"
        hint={`Texto que el cliente lee en la ficha del ${noun}: qué es, para qué sirve y por qué conviene comprarlo.`}
      >
        <textarea maxLength={5000} rows={5} value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe las características..." className={`${adminInput} mt-2 resize-y`} />
      </FormField>
      <FormField
        label="Categoría *"
        hint={`Sección de la tienda donde se mostrará el ${noun}. Las categorías se administran en el menú Categorías.`}
      >
        {categories.length === 0 ? (
          <div className="mt-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 p-2 text-[12px] text-amber-700 dark:text-amber-300">
            Cargando categorías...
          </div>
        ) : (
          <select value={draft.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={`${adminInput} mt-2`}>
            <option value="">-- Selecciona una categoría --</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField
        label="Proveedor"
        hint={`A quién le compras este ${noun} cuando un cliente hace un pedido. Es un dato interno: el cliente nunca lo ve.`}
      >
        <select value={draft.supplierId} onChange={(e) => set("supplierId", e.target.value)} className={`${adminInput} mt-2`}>
          <option value="">Sin asignar</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField
        label="Características (una por línea)"
        hint={`Puntos destacados que se muestran como lista en la ficha del ${noun}. Opcional.`}
      >
        <textarea maxLength={2400} rows={3} value={draft.highlightsText} onChange={(e) => set("highlightsText", e.target.value)} placeholder={"Origen y genética\nManejo y cuidados"} className={`${adminInput} mt-2 resize-y`} />
      </FormField>
      <FormField
        label="Especificaciones (una por línea: campo | valor)"
        hint="Datos técnicos que se muestran en una tabla, como raza, edad, color o micraje. Separa el nombre del dato y su valor con una barra |. Las filas «Especie» y «Raza» alimentan los filtros del catálogo: escribe un valor corto y siempre igual (p. ej. «Alpaca», «Huacaya»)."
      >
        <textarea maxLength={14400} rows={3} value={draft.specificationsText} onChange={(e) => set("specificationsText", e.target.value)} placeholder={"Especie | Ovino\nRaza | Corriedale\nEdad | 12 meses"} className={`${adminInput} mt-2 resize-y`} />
      </FormField>
    </div>
  );
}
