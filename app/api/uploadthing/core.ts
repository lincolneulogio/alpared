import { randomUUID } from "node:crypto";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError, UTFiles } from "uploadthing/server";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { env } from "@/lib/env";

const upload = createUploadthing();
const imageInput = z.object({
  resourceId: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});

function imageRoute(folder: string, maxFileCount = 1) {
  return upload({ image: { maxFileSize: "4MB", maxFileCount } })
    .input(imageInput)
    .middleware(async ({ req, input, files }) => {
      const session = await auth.api.getSession({ headers: req.headers });
      if (!session || !["ADMIN", "SUPERADMIN"].includes(session.user.role ?? "")) {
        throw new UploadThingError("No autorizado para subir imágenes.");
      }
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

export const uploadRouter = {
  productImage: imageRoute("products", 8),
  bannerImage: imageRoute("banners"),
  categoryImage: imageRoute("categories"),
  siteImage: imageRoute("site-assets"),
} satisfies FileRouter;

export type OurFileRouter = typeof uploadRouter;
