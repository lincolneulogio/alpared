"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";
import type { AccountProfile } from "./types";

/** Perfil del cliente; mientras carga, usa los datos de la sesión. */
export function useAccountProfile() {
  const { user: sessionUser, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", sessionUser?.id, "profile"] as const;

  const { data: profile } = useQuery({
    queryKey,
    queryFn: () => api.get("account/profile").json<AccountProfile>(),
    enabled: Boolean(sessionUser) && role === "CUSTOMER",
    staleTime: 30_000,
  });

  const { mutateAsync: updateProfile, isPending: saving } = useMutation({
    mutationFn: (data: { name?: string; phoneNumber?: string; image?: string | null }) =>
      api.put("account/profile", { json: data }).json<AccountProfile>(),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
    },
  });

  const user = profile ?? {
    id: sessionUser?.id ?? "",
    name: sessionUser?.name ?? "",
    email: sessionUser?.email ?? "",
    phoneNumber: (sessionUser as { phoneNumber?: string } | null)?.phoneNumber ?? null,
    image: sessionUser?.image ?? null,
    emailVerified: (sessionUser as { emailVerified?: boolean } | null)?.emailVerified ?? false,
  };

  return { user, updateProfile, saving };
}
