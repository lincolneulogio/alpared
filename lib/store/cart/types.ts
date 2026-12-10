import type { CatalogProduct } from "@/components/catalog/data";

/** Tipos del carrito y del pedido recién creado en el checkout. */

export interface CartLine {
  id: string;
  qty: number;
}

export interface CartLineDetailed extends CartLine {
  product: CatalogProduct;
  lineTotal: number;
}

export interface UnavailableCartLine {
  id: string;
  qty: number;
  product?: CatalogProduct;
  /** Cantidad válida sugerida; 0 si el artículo ya no se puede comprar. */
  suggestedQty?: number;
}

export interface BuyerInfo {
  name: string;
  email: string;
  phone: string;
  dni: string;
}

export interface ShippingInfo {
  department: string;
  province: string;
  district: string;
  address: string;
  method: "nacional" | "recojo";
}

export type PaymentMethod = "yape" | "transferencia" | "efectivo" | "tarjeta";

export interface PlacedOrder {
  id: string;
  accessToken: string;
  number: string;
  date: string;
  lines: CartLineDetailed[];
  subtotal: number;
  shippingCost: number;
  total: number;
  buyer: BuyerInfo;
  shipping: ShippingInfo;
  payment: PaymentMethod;
  paymentReference: string | null;
  paymentStatus: "pendiente";
}
