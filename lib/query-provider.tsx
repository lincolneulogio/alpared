"use client";

/**
 * QueryClientProvider para @tanstack/react-query.
 * Envuelve la app con un QueryClient configurado para producción.
 *
 * Uso: importa <QueryProvider> en el layout raíz o en layouts de sección.
 */
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        /**
         * staleTime: 60s — los datos recién obtenidos no se re-fetchean
         * automáticamente durante 1 minuto. Ajusta por query si necesitas
         * datos en tiempo real (staleTime: 0).
         */
        staleTime: 60 * 1000,

        /**
         * gcTime (antes cacheTime): cuánto tiempo se guardan los datos
         * inactivos antes de ser eliminados del cache.
         */
        gcTime: 5 * 60 * 1000,

        /** Reintenta una vez en caso de error de red */
        retry: 1,

        /** No refetch al enfocar la ventana en desarrollo */
        refetchOnWindowFocus: process.env.NODE_ENV === "production",
      },
      mutations: {
        /** Reintenta 0 veces en mutaciones (errores de usuario son explícitos) */
        retry: 0,
      },
    },
  });
}

/** Singleton del cliente en browser para evitar re-creación en HMR */
let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") {
    // Server: crea un cliente nuevo cada request
    return makeQueryClient();
  }
  // Browser: reutiliza el singleton
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  /**
   * useState garantiza que el QueryClient se cree una sola vez por montaje,
   * incluso con React Strict Mode en desarrollo.
   */
  const [queryClient] = useState(getQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      )}
    </QueryClientProvider>
  );
}
