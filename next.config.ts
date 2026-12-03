import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
