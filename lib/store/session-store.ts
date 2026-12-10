"use client";

import { authClient } from "@/lib/auth-client";

export type UserRole = "CUSTOMER" | "ADMIN" | "SUPERADMIN";

export const ROLE_META: Record<UserRole, { label: string; description: string }> = {
  CUSTOMER: { label: "Cliente", description: "Explora el catálogo, compra y administra sus pedidos" },
  ADMIN: { label: "Administrador", description: "Catálogo, proveedores, pedidos y pagos" },
  SUPERADMIN: { label: "Superadmin", description: "Control total de la plataforma y del negocio" },
};

export function useSessionStore() {
  const { data, isPending } = authClient.useSession();
  const value = (data?.user as { role?: string } | undefined)?.role;
  const role: UserRole | null =
    value === "CUSTOMER" || value === "ADMIN" || value === "SUPERADMIN"
      ? value
      : null;

  return {
    isLoggedIn: Boolean(data?.user),
    isPending,
    role,
    user: data?.user ?? null,
    logout: () => authClient.signOut(),
  };
}

export const useSession = useSessionStore;
