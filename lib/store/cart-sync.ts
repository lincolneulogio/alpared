import { cartLineKey, parseCartLineKey } from "@/lib/checkout/stock-policy";
import type { CartLine } from "@/lib/store/cart-store";

export interface RemoteCartLine {
  productId: string;
  variantId: string | null;
  qty: number;
}

export function mergeCartLines(local: CartLine[], remote: RemoteCartLine[]): CartLine[] {
  const merged = new Map(
    remote.map((line) => [cartLineKey(line.productId, line.variantId), line.qty]),
  );
  for (const line of local) merged.set(line.id, line.qty);
  return [...merged.entries()].map(([id, qty]) => ({ id, qty }));
}

export function toRemoteLines(lines: CartLine[]) {
  return lines.map((line) => {
    const parsed = parseCartLineKey(line.id);
    return {
      productId: parsed.productId,
      variantId: parsed.variantId ?? "",
      qty: line.qty,
    };
  });
}
