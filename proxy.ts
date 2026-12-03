import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";

function loginRedirect(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/staff" || pathname.startsWith("/staff/") || pathname === "/superadmin" || pathname.startsWith("/superadmin/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/(staff|superadmin)/, "/panel") || "/panel";
    return NextResponse.redirect(url);
  }

  // El módulo "Productos" del panel ahora se llama "Catálogo".
  if (pathname === "/panel/productos" || pathname.startsWith("/panel/productos/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/panel\/productos/, "/panel/catalogo");
    return NextResponse.redirect(url, 308);
  }

  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  const role = session?.user?.role;
  if (!session?.user) return loginRedirect(request);

  if (pathname.startsWith("/mi-cuenta") && role !== "CUSTOMER") {
    const url = request.nextUrl.clone();
    url.pathname = "/panel";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/panel") && role === "CUSTOMER") {
    const url = request.nextUrl.clone();
    url.pathname = "/mi-cuenta";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/superadmin/:path*", "/superadmin", "/staff/:path*", "/staff", "/panel/:path*", "/panel", "/mi-cuenta/:path*"],
};
