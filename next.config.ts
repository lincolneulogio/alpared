import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// La barra de comentarios de Vercel solo se inyecta en los despliegues Preview.
const vercelLive = process.env.VERCEL_ENV === "preview" ? " https://vercel.live" : "";

/*
 * CSP sin nonces (ver node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md):
 * mantiene el renderizado estático. Culqi Checkout carga su script y su iframe
 * desde *.culqi.com; UploadThing sube y sirve archivos desde sus dominios.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://*.culqi.com${vercelLive}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://images.unsplash.com https://*.ufs.sh https://utfs.io https://*.culqi.com",
  "font-src 'self' data:",
  `connect-src 'self' https://*.culqi.com https://*.uploadthing.com https://uploadthing.com https://*.ufs.sh https://utfs.io${vercelLive}`,
  `frame-src 'self' https://*.culqi.com${vercelLive}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://*.culqi.com\")" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // AlpaRed solo vende ovinos y camélidos: la sección retirada lleva al catálogo.
  async redirects() {
    return [{ source: "/lana-fibra", destination: "/catalogo", permanent: true }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Imágenes subidas con UploadThing (productos, banners, testimonios).
      { protocol: "https", hostname: "*.ufs.sh", pathname: "/f/**" },
      { protocol: "https", hostname: "utfs.io", pathname: "/f/**" },
    ],
  },
};

export default nextConfig;
