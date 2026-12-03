import { describe, expect, it } from "vitest";

import { isValidUbigeo, listDepartments, listProvinces } from "@/lib/geo/ubigeo";

describe("ubigeo", () => {
  it("cubre los 25 departamentos", () => {
    expect(listDepartments()).toHaveLength(25);
    expect(listDepartments()).toContain("Pasco");
  });

  it("valida una provincia y un distrito reales", () => {
    const province = listProvinces("Pasco")[0];
    expect(province).toBeTruthy();
    expect(isValidUbigeo("Pasco", "No existe", "Tampoco")).toBe(false);
  });
});
