"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type AdminSidebarState = {
  collapsed: boolean;
  toggleCollapse: () => void;
};

const AdminSidebarStateContext = createContext<AdminSidebarState | null>(null);
const COLLAPSED_STORAGE_KEY = "pp-panel-collapsed";

export function AdminSidebarStateProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === "1");
    } catch {
      // La navegación sigue funcionando si el almacenamiento no está disponible.
    }
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // El estado en memoria sigue funcionando si el almacenamiento no está disponible.
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ collapsed, toggleCollapse }), [collapsed, toggleCollapse]);

  return <AdminSidebarStateContext.Provider value={value}>{children}</AdminSidebarStateContext.Provider>;
}

export function useAdminSidebarState() {
  const state = useContext(AdminSidebarStateContext);
  if (!state) {
    throw new Error("useAdminSidebarState debe usarse dentro de AdminSidebarStateProvider");
  }
  return state;
}
