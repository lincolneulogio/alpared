import { describe, expect, it } from "vitest";

import {
  ADMIN_PERMISSION_MODULES,
  DEFAULT_STAFF_MODULE_ACCESS,
  canAccess,
  hasModuleAccess,
  withDefaultModuleAccess,
} from "@/lib/admin-permissions";
import { ADMIN_ROUTES, findAdminRoute } from "@/lib/admin/navigation";

describe("hasModuleAccess", () => {
  it("SUPERADMIN accede a cualquier módulo aunque no tenga permisos cargados", () => {
    expect(hasModuleAccess("SUPERADMIN", null, "suppliers")).toBe(true);
  });

  it("ADMIN solo accede a módulos habilitados explícitamente", () => {
    const permissions = { orders: true, suppliers: false };
    expect(hasModuleAccess("ADMIN", permissions, "orders")).toBe(true);
    expect(hasModuleAccess("ADMIN", permissions, "suppliers")).toBe(false);
    expect(hasModuleAccess("ADMIN", permissions, "finance")).toBe(false);
  });

  it("con varios módulos basta con que uno esté habilitado", () => {
    expect(hasModuleAccess("ADMIN", { products: true }, ["categories", "products"])).toBe(true);
    expect(hasModuleAccess("ADMIN", { site: true }, ["categories", "products"])).toBe(false);
  });

  it("deniega a clientes, roles desconocidos y ADMIN sin permisos cargados", () => {
    expect(hasModuleAccess("CUSTOMER", { orders: true }, "orders")).toBe(false);
    expect(hasModuleAccess(undefined, { orders: true }, "orders")).toBe(false);
    expect(hasModuleAccess("ADMIN", null, "orders")).toBe(false);
  });
});

describe("canAccess", () => {
  it("las rutas de SUPERADMIN quedan cerradas para ADMIN aunque tenga todos los módulos", () => {
    const all = Object.fromEntries(ADMIN_PERMISSION_MODULES.map(({ key }) => [key, true]));
    expect(canAccess("ADMIN", all, "superadmin")).toBe(false);
    expect(canAccess("SUPERADMIN", {}, "superadmin")).toBe(true);
  });
});

describe("withDefaultModuleAccess", () => {
  it("usa lo guardado y completa el resto con los valores por defecto", () => {
    const access = withDefaultModuleAccess(new Map([["suppliers", true], ["orders", false]]));
    expect(access.suppliers).toBe(true);
    expect(access.orders).toBe(false);
    expect(access.finance).toBe(DEFAULT_STAFF_MODULE_ACCESS.finance);
    expect(Object.keys(access)).toHaveLength(ADMIN_PERMISSION_MODULES.length);
  });
});

describe("findAdminRoute", () => {
  it("resuelve el dashboard solo en /panel exacto", () => {
    expect(findAdminRoute("/panel")?.path).toBe("");
  });

  it("las subpáginas heredan la ruta (y el permiso) de su módulo", () => {
    expect(findAdminRoute("/panel/catalogo/abc123")?.access).toEqual({ permission: ["catalog.products.view", "catalog.products.create", "catalog.products.update", "catalog.products.delete"] });
    expect(findAdminRoute("/panel/pedidos/AR-1")?.access).toEqual({ permission: ["orders.view", "orders.update", "orders.sourcing"] });
  });

  it("no confunde rutas con prefijo parecido ni rutas fuera del panel", () => {
    expect(findAdminRoute("/panel/catalogo-extra")).toBeNull();
    expect(findAdminRoute("/panelx")).toBeNull();
    expect(findAdminRoute("/mi-cuenta")).toBeNull();
  });

  it("devuelve null en rutas no registradas (deny by default)", () => {
    expect(findAdminRoute("/panel/no-existe")).toBeNull();
  });

  it("las páginas de sistema exigen SUPERADMIN", () => {
    for (const path of ["/auditoria", "/configuracion", "/personal", "/roles"]) {
      expect(findAdminRoute(`/panel${path}`)?.access).toBe("superadmin");
    }
  });

  it("cada ruta registrada es única", () => {
    const paths = ADMIN_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
