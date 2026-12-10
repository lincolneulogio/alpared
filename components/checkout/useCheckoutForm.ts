"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { listDistricts, listProvinces } from "@/lib/geo/ubigeo";
import { PERU_DEPARTMENTS } from "@/lib/site/types";
import { useAccountAddresses, useAccountProfile, type AccountAddress } from "@/lib/store/account-store";

export type DocumentKind = "boleta" | "factura";

export interface BuyerFields {
  name: string;
  email: string;
  phone: string;
  dni: string;
  documentKind: DocumentKind;
  ruc: string;
  businessName: string;
}

export interface ShippingFields {
  department: string;
  province: string;
  district: string;
  address: string;
}

const EMPTY_BUYER: BuyerFields = { name: "", email: "", phone: "", dni: "", documentKind: "boleta", ruc: "", businessName: "" };
const EMPTY_SHIPPING: ShippingFields = { department: "", province: "", district: "", address: "" };
type AutofilledField = "name" | "email" | "phone";

function isAutofilledField(key: keyof BuyerFields): key is AutofilledField {
  return key === "name" || key === "email" || key === "phone";
}

function isDepartment(value: string): value is (typeof PERU_DEPARTMENTS)[number] {
  return (PERU_DEPARTMENTS as readonly string[]).includes(value);
}

/** Datos del comprador y la entrega: autocompletado desde la cuenta, direcciones guardadas y validación por paso. */
export function useCheckoutForm() {
  const { user: accountUser } = useAccountProfile();
  const { addresses, isLoading: addressesLoading } = useAccountAddresses();
  const [buyer, setBuyer] = useState<BuyerFields>(EMPTY_BUYER);
  const [shipping, setShipping] = useState<ShippingFields>(EMPTY_SHIPPING);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const buyerTouched = useRef<Record<AutofilledField, boolean>>({ name: false, email: false, phone: false });
  const addressSelectionHandled = useRef(false);

  const setBuyerField = useCallback(<K extends keyof BuyerFields>(key: K, value: BuyerFields[K]) => {
    if (isAutofilledField(key)) buyerTouched.current[key] = true;
    setBuyer((current) => ({ ...current, [key]: value }));
  }, []);

  /** Cambiar el departamento o la provincia limpia los niveles inferiores. */
  const setShippingField = useCallback((key: keyof ShippingFields, value: string) => {
    addressSelectionHandled.current = true;
    setShipping((current) => {
      if (key === "department") return { ...current, department: value, province: "", district: "" };
      if (key === "province") return { ...current, province: value, district: "" };
      return { ...current, [key]: value };
    });
  }, []);

  const applySavedAddress = useCallback((address: AccountAddress) => {
    setSelectedAddressId(address.id);
    setShipping({ department: address.department, province: address.province, district: address.district, address: address.address });
    addressSelectionHandled.current = true;
  }, []);

  useEffect(() => {
    if (!accountUser.id) return;
    setBuyer((current) => ({
      ...current,
      name: buyerTouched.current.name ? current.name : accountUser.name,
      email: buyerTouched.current.email ? current.email : accountUser.email,
      phone: buyerTouched.current.phone ? current.phone : (accountUser.phoneNumber ?? "").replace(/^\+?51\s*/, ""),
    }));
  }, [accountUser]);

  // Preselección de territorio desde la URL (?departamento=&provincia=&distrito=).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("departamento");
    if (!requested || !isDepartment(requested)) return;
    const requestedProvince = params.get("provincia") ?? "";
    const requestedDistrict = params.get("distrito") ?? "";
    const province = listProvinces(requested).includes(requestedProvince) ? requestedProvince : "";
    const district = province && listDistricts(requested, province).includes(requestedDistrict) ? requestedDistrict : "";
    setShipping((current) => ({ ...current, department: requested, province, district }));
    addressSelectionHandled.current = true;
  }, []);

  useEffect(() => {
    if (addressesLoading || addresses.length === 0) return;
    if (!accountUser.id && addressSelectionHandled.current) return;
    if (accountUser.id && selectedAddressId && addresses.some((address) => address.id === selectedAddressId)) return;
    const preferred = addresses.find((address) => address.principal) ?? addresses[0];
    if (preferred) applySavedAddress(preferred);
  }, [accountUser.id, addresses, addressesLoading, applySavedAddress, selectedAddressId]);

  const isAccountCustomer = Boolean(accountUser.id);
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId)
    ?? addresses.find((address) => address.principal)
    ?? addresses[0];
  const profileIncomplete = isAccountCustomer && (!buyer.name.trim() || !buyer.email.trim() || !buyer.phone.trim());
  const addressIncomplete = isAccountCustomer && !addressesLoading && (addresses.length === 0 || !selectedAddress);
  const checkoutBlocked = !isAccountCustomer || profileIncomplete || addressIncomplete || addressesLoading;

  const validateBuyerStep = (): boolean => {
    const problem = buyerStepProblem(isAccountCustomer, buyer);
    if (problem) toast.error(problem);
    return !problem;
  };

  const validateShippingStep = (): boolean => {
    const problem = !shipping.department
      ? "Por favor selecciona tu departamento de entrega."
      : !shipping.address.trim() ? "Por favor ingresa la dirección de entrega." : null;
    if (problem) toast.error(problem);
    return !problem;
  };

  return {
    buyer,
    shipping,
    setBuyerField,
    setShippingField,
    addresses,
    addressesLoading,
    selectedAddress,
    applySavedAddress,
    isAccountCustomer,
    profileIncomplete,
    checkoutBlocked,
    validateBuyerStep,
    validateShippingStep,
  };
}

export type CheckoutForm = ReturnType<typeof useCheckoutForm>;

function buyerStepProblem(isAccountCustomer: boolean, buyer: BuyerFields): string | null {
  if (!isAccountCustomer) return "Inicia sesión con una cuenta de cliente para continuar.";
  if (!buyer.name.trim()) return "Por favor completa tus nombres y apellidos.";
  if (!buyer.email.trim() || !buyer.email.includes("@")) return "Por favor ingresa un correo electrónico válido.";
  if (!buyer.phone.trim()) return "Por favor ingresa tu número de teléfono.";
  if (buyer.documentKind === "factura") {
    if (!/^\d{11}$/.test(buyer.ruc.trim())) return "Por favor ingresa un RUC válido de 11 dígitos.";
    if (!buyer.businessName.trim()) return "Por favor ingresa la razón social de la empresa.";
  }
  return null;
}
