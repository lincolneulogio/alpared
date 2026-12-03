import { SchemaMarkupScript } from "@/components/common";
import { env } from "@/lib/env";
import {
  TopBar,
  Navbar,
  HeroSection,
  AboutSection,
  CategoriesSection,
  FeaturedProductsSection,
  TestimonialsCarousel,
  ImpactSection,
  SiteFooter,
} from "@/components/home";

export default function Home() {
  const localBusinessSchema = {
    name: "AlpaRed",
    description:
      "AlpaRed, comercializadora en línea de ovinos y camélidos de los Andes, de proveedores seleccionados y con flete incluido a todo el Perú.",
    address: {
      addressCountry: "PE",
    },
    openingHoursSpecification: [
      {
        dayOfWeek: "Monday",
        opens: "09:00",
        closes: "18:00",
      },
      {
        dayOfWeek: "Tuesday",
        opens: "09:00",
        closes: "18:00",
      },
      {
        dayOfWeek: "Wednesday",
        opens: "09:00",
        closes: "18:00",
      },
      {
        dayOfWeek: "Thursday",
        opens: "09:00",
        closes: "18:00",
      },
      {
        dayOfWeek: "Friday",
        opens: "09:00",
        closes: "18:00",
      },
      {
        dayOfWeek: "Saturday",
        opens: "10:00",
        closes: "16:00",
      },
    ],
    image: `${env.NEXT_PUBLIC_APP_URL}/og-alpared.png`,
    url: env.NEXT_PUBLIC_APP_URL,
  };

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans dark:bg-background">
      <SchemaMarkupScript localBusiness={localBusinessSchema} />
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <AboutSection />
        <CategoriesSection />
        <FeaturedProductsSection />
        <TestimonialsCarousel />
        <ImpactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
