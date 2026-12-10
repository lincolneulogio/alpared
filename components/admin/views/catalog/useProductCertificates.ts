"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { adminGet, adminSend, errorMessage } from "@/lib/admin/client-request";
import type { CertificateType } from "@/lib/catalog/certificates";
import { useUploadThing } from "@/lib/uploadthing";

export interface ProductCertificateRow {
  id: string;
  name: string;
  type: CertificateType;
  url: string;
  createdAt: string;
}

export interface CertificateDraft {
  name: string;
  type: CertificateType;
  file: File | null;
}

export const EMPTY_CERTIFICATE_DRAFT: CertificateDraft = { name: "", type: "senasa", file: null };

/** Lista, sube y quita los certificados de un artículo. */
export function useProductCertificates(productId: string) {
  const endpoint = `/api/admin/catalog/products/${encodeURIComponent(productId)}/certificates`;
  const queryKey = ["admin", "product-certificates", productId] as const;
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey,
    queryFn: () => adminGet<ProductCertificateRow[]>(endpoint, "No se pudieron cargar los certificados"),
  });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const { startUpload, isUploading } = useUploadThing("productCertificate");
  const load = () => queryClient.invalidateQueries({ queryKey });

  async function add(draft: CertificateDraft): Promise<boolean> {
    if (!draft.file || draft.name.trim().length < 2) {
      setActionError("Escribe un nombre y elige el archivo del certificado.");
      return false;
    }
    setBusy(true);
    setActionError("");
    try {
      const uploaded = await startUpload([draft.file], { productId });
      const file = uploaded?.[0];
      if (!file?.customId || !file.ufsUrl) throw new Error("La subida terminó sin devolver el archivo. Inténtalo de nuevo.");
      await adminSend(endpoint, "POST", "No se pudo guardar el certificado", {
        name: draft.name.trim(),
        type: draft.type,
        fileKey: file.customId,
        url: file.ufsUrl,
      });
      toast.success("Certificado publicado en la ficha");
      await load();
      return true;
    } catch (cause) {
      const message = errorMessage(cause, "No se pudo subir el certificado");
      setActionError(message);
      toast.error(message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function remove(certificate: ProductCertificateRow): Promise<void> {
    setBusy(true);
    setActionError("");
    try {
      await adminSend(`${endpoint}?certificateId=${encodeURIComponent(certificate.id)}`, "DELETE", "No se pudo quitar el certificado");
      toast.success("Certificado quitado");
      await load();
    } catch (cause) {
      const message = errorMessage(cause, "No se pudo quitar el certificado");
      setActionError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return {
    certificates: list.data ?? [],
    loading: list.isLoading,
    busy: busy || isUploading,
    error: actionError || (list.error ? errorMessage(list.error, "No se pudieron cargar los certificados") : ""),
    add,
    remove,
  };
}
