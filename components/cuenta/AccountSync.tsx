"use client";

import { useEffect } from "react";

import { authClient } from "@/lib/auth-client";
import { api } from "@/lib/http";
import { useCartStore } from "@/lib/store/cart-store";
import { mergeCartLines, toRemoteLines, type RemoteCartLine } from "@/lib/store/cart-sync";

export function AccountSync() {
  const session = authClient.useSession();
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const role = (session.data?.user as { role?: string } | undefined)?.role;
  const customerId = role === "CUSTOMER" ? session.data?.user.id : undefined;

  useEffect(() => {
    if (session.isPending || !customerId || !hasHydrated) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let syncTimer: ReturnType<typeof setTimeout> | undefined;

    const localFavorites = window.localStorage.getItem("pp-favorites-store");
    let favoriteIds: string[] = [];
    try {
      const parsed = JSON.parse(localFavorites ?? "{}") as { state?: { favorites?: string[] } };
      favoriteIds = parsed.state?.favorites ?? [];
    } catch {
      favoriteIds = [];
    }

    void (async () => {
      await api.post("account/orders/claim").catch(() => null);
      if (favoriteIds.length > 0) {
        await api.post("account/favorites/merge", { json: { productIds: favoriteIds } }).catch(() => null);
      }
      const remote = await api.get("account/cart").json<{ lines: RemoteCartLine[] }>().catch(() => null);
      if (cancelled) return;

      const localLines = useCartStore.getState().rawLines;
      const merged = remote ? mergeCartLines(localLines, remote.lines) : localLines;
      useCartStore.setState({ rawLines: merged });
      if (remote) {
        await api.put("account/cart", { json: { lines: toRemoteLines(merged) } }).catch(() => null);
      }
      if (cancelled) return;

      let lastCart = JSON.stringify(merged);
      unsubscribe = useCartStore.subscribe((state) => {
        const serialized = JSON.stringify(state.rawLines);
        if (serialized === lastCart) return;
        lastCart = serialized;
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          void api.put("account/cart", { json: { lines: toRemoteLines(state.rawLines) } }).catch(() => null);
        }, 300);
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
      if (syncTimer) clearTimeout(syncTimer);
    };
  }, [customerId, hasHydrated, session.isPending]);

  return null;
}
