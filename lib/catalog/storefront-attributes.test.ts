import { describe, expect, it } from "vitest";

import { attributeKey, regionFromLocation, specificationValue } from "./storefront-attributes";

describe("regionFromLocation", () => {
  it("finds the region in a free-text location", () => {
    expect(regionFromLocation("Fundición de Tinyahuarco, Pasco")).toBe("Pasco");
    expect(regionFromLocation("Comunidad de Macusani - PUNO")).toBe("Puno");
    expect(regionFromLocation("Sicuani, cuzco")).toBe("Cusco");
    expect(regionFromLocation("Huaraz, Ancash")).toBe("Áncash");
  });

  it("prefers the last region mentioned", () => {
    expect(regionFromLocation("Av. Lima 123, Puno")).toBe("Puno");
    expect(regionFromLocation("Trujillo, La Libertad")).toBe("La Libertad");
  });

  it("returns null when no region is recognised", () => {
    expect(regionFromLocation("")).toBeNull();
    expect(regionFromLocation(null)).toBeNull();
    expect(regionFromLocation("Fundo Los Andes km 12")).toBeNull();
    expect(regionFromLocation("Limalpa")).toBeNull();
  });
});

describe("specificationValue", () => {
  const specs = [
    { label: "Especie", value: "Alpaca" },
    { label: " raza ", value: " Huacaya " },
    { label: "Color", value: "" },
  ];

  it("matches labels ignoring case, accents and spaces", () => {
    expect(specificationValue(specs, "Raza")).toBe("Huacaya");
    expect(specificationValue(specs, "especie")).toBe("Alpaca");
  });

  it("returns null for missing or empty values", () => {
    expect(specificationValue(specs, "Color")).toBeNull();
    expect(specificationValue(specs, "Sexo")).toBeNull();
    expect(specificationValue(undefined, "Raza")).toBeNull();
  });
});

describe("attributeKey", () => {
  it("builds URL-safe keys", () => {
    expect(attributeKey("Huacaya Suri")).toBe("huacaya-suri");
    expect(attributeKey("Áncash")).toBe("ancash");
  });
});
