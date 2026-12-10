"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";
import type { AccountAddress } from "./types";

/** Libreta de direcciones del cliente. */
export function useAccountAddresses() {
  const { isLoggedIn, user, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", user?.id, "addresses"] as const;

  const { data: addresses = [], isLoading } = useQuery<AccountAddress[]>({
    queryKey,
    queryFn: () => api.get("account/addresses").json<AccountAddress[]>(),
    enabled: isLoggedIn && role === "CUSTOMER",
    staleTime: 30_000,
  });

  const refetch = () => queryClient.invalidateQueries({ queryKey });

  const { mutateAsync: saveAddress } = useMutation({
    mutationFn: (addr: Partial<AccountAddress> & { address: string; district: string; province: string; department: string }) =>
      addr.id
        ? api.put("account/addresses", { json: addr }).json<AccountAddress>()
        : api.post("account/addresses", { json: addr }).json<AccountAddress>(),
    onSuccess: () => refetch(),
  });

  const { mutateAsync: removeAddress } = useMutation({
    mutationFn: (id: string) => api.delete(`account/addresses?id=${id}`),
    onSuccess: () => refetch(),
  });

  const { mutateAsync: setPrincipal } = useMutation({
    mutationFn: (id: string) => {
      const addr = addresses.find((a) => a.id === id);
      if (!addr) throw new Error("Dirección no encontrada");
      return api.put("account/addresses", { json: { ...addr, principal: true } }).json<AccountAddress>();
    },
    onSuccess: () => refetch(),
  });

  return { addresses, isLoading, saveAddress, removeAddress, setPrincipal };
}
