import type { Metadata } from "next";
import { Outfit, Montserrat } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Providers } from "@/app/providers";
import { Toaster } from "sonner";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { SchemaMarkupScript } from "@/components/common";
import { env } from "@/lib/env";

const outfit = Outfit({
  variable: "--font-outfit-var",
  subsets: ["latin"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat-var",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: "AlpaRed | Ovinos y camélidos de los Andes",
  description:
    "AlpaRed, comercializadora en línea de ovinos y camélidos de los Andes, de proveedores seleccionados y con flete incluido a todo el Perú.",
  applicationName: "AlpaRed",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    title: "AlpaRed | Ovinos y camélidos de los Andes",
    description:
      "AlpaRed, comercializadora en línea de ovinos y camélidos de los Andes, de proveedores seleccionados y con flete incluido a todo el Perú.",
    images: [{ url: "/og-alpared.png", width: 1200, height: 630, alt: "AlpaRed" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationSchema = {
    name: "AlpaRed",
    url: env.NEXT_PUBLIC_APP_URL,
    logo: `${env.NEXT_PUBLIC_APP_URL}/emblema-alpared.png`,
    description:
      "AlpaRed, comercializadora en línea de ovinos y camélidos de los Andes, de proveedores seleccionados y con flete incluido a todo el Perú.",
    address: {
      addressCountry: "PE",
    },
    contactPoint: {
      telephone: "+51 1 2345678",
      email: "info@alpared.com",
    },
    sameAs: [
      "https://www.facebook.com/alpared",
      "https://www.instagram.com/alpared",
      "https://www.twitter.com/alpared",
    ],
  };

  return (
    /**
     * suppressHydrationWarning: next-themes modifica el atributo `class`
     * en el servidor para evitar el flash de tema, lo que causa una
     * discrepancia de hidratación esperada. Este flag la silencia.
     */
    <html
      lang="es"
      className={cn(outfit.variable, montserrat.variable)}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <SchemaMarkupScript organization={organizationSchema} />
      </head>
      <body>
        <NuqsAdapter>
          <Providers>{children}</Providers>
          <Toaster position="bottom-right" richColors closeButton />
        </NuqsAdapter>
      </body>
    </html>
  );
}
