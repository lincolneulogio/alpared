import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError, UTFiles } from "uploadthing/server";
import { z } from "zod";

import { getSiteStaffSession, type SiteStaffRequirement } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { supplierReceiptFolder } from "@/lib/orders/supplier-receipts";
import { certificateFolder } from "@/lib/catalog/certificates";
import { auth } from "@/lib/auth";
import { user } from "@/lib/db/schema/auth";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { acceptsPaymentProof, customerReceiptFolder } from "@/lib/orders/payment-proof";
import { products } from "@/lib/db/schema/catalog";

const upload = createUploadthing();
const imageInput = z.object({
  resourceId: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});
const receiptInput = z.object({
  orderId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  itemId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  kind: z.enum(["advance", "balance"]),
});

const profileImage = upload({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
  .input(imageInput)
  .middleware(async ({ req, input, files }) => {
    const session = await auth.api.getSession({ headers: req.headers }).catch(() => null);
    if (!session?.user || session.user.id !== input.resourceId) {
      throw new UploadThingError("Inicia sesión para subir tu foto de perfil.");
    }
    if (!env.UPLOADTHING_TOKEN) throw new UploadThingError("El servicio de imágenes no está configurado.");
    const [account] = await db.select({ isActive: user.isActive }).from(user).where(eq(user.id, session.user.id)).limit(1);
    if (!account?.isActive) throw new UploadThingError("La cuenta está desactivada.");
    const file = files[0];
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || /\.svgz?$/i.test(file.name)) {
      throw new UploadThingError("La foto debe ser JPG, PNG o WebP.");
    }
    const folder = `profiles/${session.user.id}`;
    return {
      userId: session.user.id,
      [UTFiles]: [{ ...file, customId: `${folder}/${randomUUID()}${file.name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase() ?? ".webp"}` }],
    };
  })
  .onUploadComplete(async ({ metadata }) => ({ uploadedBy: metadata.userId }));

function imageRoute(folder: string, access: SiteStaffRequirement, maxFileCount = 1) {
  return upload({ image: { maxFileSize: "4MB", maxFileCount } })
    .input(imageInput)
    .middleware(async ({ req, input, files }) => {
      const { session } = await getSiteStaffSession(access, req.headers);
      if (!session) throw new UploadThingError("No autorizado para subir imágenes.");
      if (!env.UPLOADTHING_TOKEN) {
        throw new UploadThingError("El servicio de imágenes no está configurado.");
      }

      // Validación estricta en el servidor: rechazar SVG
      for (const file of files) {
        const lowerName = file.name.toLowerCase();
        if (
          file.type === "image/svg+xml" ||
          lowerName.endsWith(".svg") ||
          lowerName.endsWith(".svgz")
        ) {
          throw new UploadThingError(
            `No se permiten archivos SVG ("${file.name}"). Sube imágenes en formato WebP, JPG o PNG.`
          );
        }
      }

      const resourceFolder = `${folder}/${input.resourceId}`;
      return {
        userId: session.user.id,
        folder: resourceFolder,
        [UTFiles]: files.map((file) => {
          const extension = file.name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase() ?? ".webp";
          return {
            ...file,
            customId: `${resourceFolder}/${randomUUID()}${extension}`,
          };
        }),
      };
    })
    .onUploadComplete(async ({ metadata }) => ({
      uploadedBy: metadata.userId,
      folder: metadata.folder,
    }));
}

const supplierPaymentReceipt = upload({
  image: { maxFileSize: "4MB", maxFileCount: 1, acl: "private" },
  pdf: { maxFileSize: "4MB", maxFileCount: 1, acl: "private" },
})
  .input(receiptInput)
  .middleware(async ({ req, input, files }) => {
    const { session } = await getSiteStaffSession({ permission: "orders.sourcing" }, req.headers);
    if (!session) throw new UploadThingError("No autorizado para subir comprobantes.");
    if (!env.UPLOADTHING_TOKEN) {
      throw new UploadThingError("El servicio de archivos no está configurado.");
    }
    if (files.length !== 1) throw new UploadThingError("Sube un solo comprobante por pago.");
    const file = files[0];
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" && lowerName.endsWith(".pdf");
    const isImage = file.type.startsWith("image/") && !["image/svg+xml"].includes(file.type)
      && !lowerName.endsWith(".svg") && !lowerName.endsWith(".svgz");
    if (!isPdf && !isImage) {
      throw new UploadThingError("El comprobante debe ser una imagen JPG, PNG o WebP, o un PDF.");
    }

    const [line] = await db.select({ id: orderItems.id }).from(orderItems)
      .where(and(eq(orderItems.orderId, input.orderId), eq(orderItems.id, input.itemId))).limit(1);
    if (!line) throw new UploadThingError("La línea no pertenece a este pedido.");

    const folder = supplierReceiptFolder(input.orderId, input.itemId, input.kind);
    return {
      userId: session.user.id,
      folder,
      [UTFiles]: [{
        ...file,
        customId: `${folder}/${randomUUID()}${file.name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase() ?? (isPdf ? ".pdf" : ".webp")}`,
      }],
    };
  })
  .onUploadComplete(async ({ metadata }) => ({ uploadedBy: metadata.userId, folder: metadata.folder }));

const certificateInput = z.object({ productId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/) });

/** Certificados públicos del artículo: PDF o imagen, guardados en la carpeta del producto. */
const productCertificate = upload({
  pdf: { maxFileSize: "8MB", maxFileCount: 1 },
  image: { maxFileSize: "8MB", maxFileCount: 1 },
})
  .input(certificateInput)
  .middleware(async ({ req, input, files }) => {
    const { session } = await getSiteStaffSession({ permission: "catalog.products.update" }, req.headers);
    if (!session) throw new UploadThingError("No autorizado para subir certificados.");
    if (!env.UPLOADTHING_TOKEN) throw new UploadThingError("El servicio de archivos no está configurado.");
    if (files.length !== 1) throw new UploadThingError("Sube un certificado a la vez.");
    const file = files[0];
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" && lowerName.endsWith(".pdf");
    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (!isPdf && !isImage) throw new UploadThingError("El certificado debe ser un PDF o una imagen JPG, PNG o WebP.");

    const [product] = await db.select({ id: products.id }).from(products).where(eq(products.id, input.productId)).limit(1);
    if (!product) throw new UploadThingError("El artículo no existe.");

    const folder = certificateFolder(input.productId);
    const extension = file.name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase() ?? (isPdf ? ".pdf" : ".webp");
    return {
      userId: session.user.id,
      folder,
      [UTFiles]: [{ ...file, customId: `${folder}/${randomUUID()}${extension}` }],
    };
  })
  .onUploadComplete(async ({ metadata }) => ({ uploadedBy: metadata.userId, folder: metadata.folder }));

const orderInput = z.object({ orderId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/) });

/** Captura privada del pago del cliente (Yape o transferencia) para el pedido que está pagando. */
const customerPaymentReceipt = upload({
  image: { maxFileSize: "4MB", maxFileCount: 1, acl: "private" },
  pdf: { maxFileSize: "4MB", maxFileCount: 1, acl: "private" },
})
  .input(orderInput)
  .middleware(async ({ req, input, files }) => {
    const session = await auth.api.getSession({ headers: req.headers }).catch(() => null);
    if (!session?.user) throw new UploadThingError("Inicia sesión para adjuntar el comprobante.");
    if (!env.UPLOADTHING_TOKEN) throw new UploadThingError("El servicio de archivos no está configurado.");
    if (files.length !== 1) throw new UploadThingError("Adjunta un solo comprobante.");
    const file = files[0];
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" && lowerName.endsWith(".pdf");
    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (!isPdf && !isImage) throw new UploadThingError("El comprobante debe ser una imagen JPG, PNG o WebP, o un PDF.");

    const [account] = await db.select({ role: user.role, isActive: user.isActive }).from(user).where(eq(user.id, session.user.id)).limit(1);
    if (!account?.isActive || account.role !== "CUSTOMER") throw new UploadThingError("Esta acción es solo para clientes.");
    const [order] = await db.select({
      userId: orders.userId, sourcingStatus: orders.sourcingStatus, status: orders.status,
      paymentStatus: orders.paymentStatus, paymentMethod: orders.paymentMethod,
    }).from(orders).where(eq(orders.id, input.orderId)).limit(1);
    if (!order || order.userId !== session.user.id) throw new UploadThingError("Pedido no encontrado.");
    if (!acceptsPaymentProof(order)) throw new UploadThingError("Este pedido no admite un comprobante de pago ahora.");

    const folder = customerReceiptFolder(input.orderId);
    const extension = file.name.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0]?.toLowerCase() ?? (isPdf ? ".pdf" : ".webp");
    return {
      userId: session.user.id,
      folder,
      [UTFiles]: [{ ...file, customId: `${folder}/${randomUUID()}${extension}` }],
    };
  })
  .onUploadComplete(async ({ metadata }) => ({ uploadedBy: metadata.userId, folder: metadata.folder }));

export const uploadRouter = {
  profileImage,
  productImage: imageRoute("products", { permission: ["catalog.products.create", "catalog.products.update"] }, 8),
  bannerImage: imageRoute("banners", { permission: "site.banners.update" }),
  categoryImage: imageRoute("categories", { permission: ["catalog.categories.create", "catalog.categories.update"] }),
  siteImage: imageRoute("site-assets", { permission: "site.content.update" }),
  supplierPaymentReceipt,
  productCertificate,
  customerPaymentReceipt,
} satisfies FileRouter;

export type OurFileRouter = typeof uploadRouter;
