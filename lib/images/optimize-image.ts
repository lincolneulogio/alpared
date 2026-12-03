/**
 * Utilidad de optimización y validación de imágenes del lado del cliente.
 * - Rechaza terminantemente archivos SVG (.svg, image/svg+xml).
 * - Convierte automáticamente imágenes (JPG, PNG, GIF, BMP, etc.) al formato estándar WebP (.webp).
 * - Optimiza resolución y comprime con calidad balanceada para máximo rendimiento web.
 */

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.0 a 1.0 (default 0.88)
}

const FORBIDDEN_EXTENSIONS = [".svg", ".svgz"];
const ALLOWED_MIME_PREFIX = "image/";

/**
 * Valida que un archivo sea una imagen válida y NO sea un SVG.
 */
export function validateImageFile(file: File): void {
  const lowerName = file.name.toLowerCase();

  // 1. Bloqueo estricto de SVG
  if (
    file.type === "image/svg+xml" ||
    FORBIDDEN_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  ) {
    throw new Error(
      `No se permiten archivos SVG ("${file.name}"). Por seguridad y optimización, sube imágenes en formato JPG, PNG o WebP.`
    );
  }

  // 2. Validación de tipo MIME de imagen
  if (!file.type.startsWith(ALLOWED_MIME_PREFIX) && !/\.(png|jpe?g|webp|bmp|gif|avif)$/i.test(lowerName)) {
    throw new Error(`El archivo "${file.name}" no es una imagen válida.`);
  }
}

/**
 * Convierte un nombre de archivo a extensión .webp limpia.
 */
function toWebpFilename(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  const base = lastDot > 0 ? filename.substring(0, lastDot) : filename;
  return `${base}.webp`;
}

/**
 * Convierte y optimiza cualquier archivo de imagen (PNG, JPG, etc.) a formato WebP (.webp).
 */
export async function optimizeImageToWebP(
  file: File,
  options: ImageOptimizationOptions = {}
): Promise<File> {
  // Validación preliminar
  validateImageFile(file);

  const { maxWidth = 2560, maxHeight = 2560, quality = 0.88 } = options;

  // Si ya es un WebP pequeño/óptimo y no requiere redimensionar, podemos validar que cargue bien
  return new Promise<File>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error(`No se pudo leer la imagen "${file.name}".`));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error(`La imagen "${file.name}" está corrupta o no es soportada.`));

      img.onload = () => {
        try {
          let { width, height } = img;

          // Redimensionar proporcionalmente si supera los límites máximos
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            return reject(new Error("No se pudo obtener el contexto 2D para optimizar la imagen."));
          }

          // Dibujar sobre canvas
          ctx.drawImage(img, 0, 0, width, height);

          // Exportar a WebP
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                return reject(new Error(`Error al codificar "${file.name}" a WebP.`));
              }

              const webpName = toWebpFilename(file.name);
              const webpFile = new File([blob], webpName, {
                type: "image/webp",
                lastModified: Date.now(),
              });

              resolve(webpFile);
            },
            "image/webp",
            quality
          );
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Error desconocido al optimizar la imagen."));
        }
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Valida y optimiza un array de imágenes a WebP en lote.
 */
export async function optimizeImagesToWebP(
  files: File[],
  options: ImageOptimizationOptions = {}
): Promise<File[]> {
  const optimizedFiles: File[] = [];

  for (const file of files) {
    const webpFile = await optimizeImageToWebP(file, options);
    optimizedFiles.push(webpFile);
  }

  return optimizedFiles;
}
