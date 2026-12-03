export type SupplierData = {
  id: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  notes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SupplierForm = Omit<SupplierData, "id" | "createdAt" | "updatedAt">;

export const emptySupplierForm: SupplierForm = {
  name: "",
  phone: "",
  email: "",
  location: "",
  notes: "",
  isActive: true,
};

export function formFromSupplier(supplier: SupplierData): SupplierForm {
  const { name, phone, email, location, notes, isActive } = supplier;
  return { name, phone, email, location, notes, isActive };
}

/** Reemplaza el proveedor con el mismo id o lo agrega al final. */
export function upsertSupplier(rows: SupplierData[], saved: SupplierData): SupplierData[] {
  const idx = rows.findIndex((row) => row.id === saved.id);
  return idx >= 0 ? [...rows.slice(0, idx), saved, ...rows.slice(idx + 1)] : [...rows, saved];
}
