"use client";

/**
 * Providers raíz: ThemeProvider, QueryProvider y rehidratación del carrito
 * después del primer render para mantener la hidratación SSR consistente.
 */
import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { QueryProvider } from "@/lib/query-provider";
import { useCartStore } from "@/lib/store/cart-store";
import { AdminSidebarStateProvider } from "@/components/admin/AdminSidebarState";
import { SessionInactivityTracker } from "@/components/auth/SessionInactivityTracker";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      scriptProps={{ type: "application/json" }}
    >
      <QueryProvider>
        <AdminSidebarStateProvider>
          <SessionInactivityTracker />
          {children}
        </AdminSidebarStateProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
