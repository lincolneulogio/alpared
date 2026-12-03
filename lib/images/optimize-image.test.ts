import { describe, expect, it } from "vitest";
import { validateImageFile } from "./optimize-image";

describe("validateImageFile", () => {
  it("rechaza archivos con tipo MIME image/svg+xml", () => {
    const file = new File(["<svg></svg>"], "logo.svg", { type: "image/svg+xml" });
    expect(() => validateImageFile(file)).toThrow(/No se permiten archivos SVG/);
  });

  it("rechaza archivos con extensión .svg incluso si el MIME es genérico", () => {
    const file = new File(["<svg></svg>"], "icono.svg", { type: "application/octet-stream" });
    expect(() => validateImageFile(file)).toThrow(/No se permiten archivos SVG/);
  });

  it("rechaza archivos con extensión .svgz", () => {
    const file = new File([""], "grafico.svgz", { type: "image/svgz" });
    expect(() => validateImageFile(file)).toThrow(/No se permiten archivos SVG/);
  });

  it("rechaza archivos que no son imágenes (ej. pdf o txt)", () => {
    const file = new File(["documento"], "manual.pdf", { type: "application/pdf" });
    expect(() => validateImageFile(file)).toThrow(/no es una imagen válida/);
  });

  it("acepta imágenes JPG válidas", () => {
    const file = new File(["fake-jpg-content"], "alpaca.jpg", { type: "image/jpeg" });
    expect(() => validateImageFile(file)).not.toThrow();
  });

  it("acepta imágenes PNG válidas", () => {
    const file = new File(["fake-png-content"], "alpaca.png", { type: "image/png" });
    expect(() => validateImageFile(file)).not.toThrow();
  });

  it("acepta imágenes WebP válidas", () => {
    const file = new File(["fake-webp-content"], "ovino.webp", { type: "image/webp" });
    expect(() => validateImageFile(file)).not.toThrow();
  });
});
