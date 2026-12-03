import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AlpaRed",
      short_name: "AlpaRed",
    description: "Comercializadora en línea de ovinos y camélidos de los Andes, con flete incluido a todo el Perú.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a2a1b",
    theme_color: "#164b2d",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
