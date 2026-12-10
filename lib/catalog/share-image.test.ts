import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_APP_URL: "https://alpared.pe" } }));

const { absoluteImageUrl, loadDrawableImage } = await import("./share-image");

function mockFetch(response: Response | Error) {
  const fn = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("absoluteImageUrl", () => {
  it("resuelve rutas relativas contra la URL pública", () => {
    expect(absoluteImageUrl("/images/a.jpg")).toBe("https://alpared.pe/images/a.jpg");
    expect(absoluteImageUrl("images/a.jpg")).toBe("https://alpared.pe/images/a.jpg");
    expect(absoluteImageUrl("https://cdn.test/a.jpg")).toBe("https://cdn.test/a.jpg");
  });
});

describe("loadDrawableImage", () => {
  it("devuelve un data URL para JPEG y PNG", async () => {
    const fetchFn = mockFetch(new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } }));
    expect(await loadDrawableImage("/a.jpg")).toBe("data:image/jpeg;base64,AQID");
    expect(fetchFn).toHaveBeenCalledWith("https://alpared.pe/a.jpg", expect.anything());
  });

  it("descarta formatos que no se pueden dibujar", async () => {
    mockFetch(new Response(new Uint8Array([1]), { headers: { "content-type": "image/webp" } }));
    expect(await loadDrawableImage("/a.webp")).toBeNull();
  });

  it("no rompe la vista previa si el origen falla", async () => {
    mockFetch(new Response("no", { status: 404, headers: { "content-type": "image/png" } }));
    expect(await loadDrawableImage("/a.png")).toBeNull();
    mockFetch(new Error("timeout"));
    expect(await loadDrawableImage("/a.png")).toBeNull();
  });
});
