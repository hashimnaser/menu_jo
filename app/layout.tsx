import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import Brand from "@/components/Brand";
import { getLocale } from "@/lib/i18n";
import { metadataBase } from "@/lib/seo";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const font = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], variable: "--font-ar" });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = locale === "ar" ? "MenU | قوائم مطاعم الأردن" : "MenU | Restaurant Menus in Jordan";
  const description = locale === "ar"
    ? "تصفح قوائم المطاعم في الأردن وابحث عن وجبتك."
    : "Browse restaurant menus in Jordan and find your next meal.";
  return {
    metadataBase,
    title: {
      default: title,
      template: "%s | MenuJo",
    },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: "MenuJo",
      title,
      description,
      locale: locale === "ar" ? "ar_JO" : "en_US",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "MenuJo - دليل منيوهات مطاعم الأردن" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
    verification: {
      google: "Vq3G3yo5NWyP3Khtjt6mW-7dV5BGB3390ML4l48rpMY",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={font.variable}>
      <body className="font-sans antialiased">
        <Brand locale={locale} />
        {children}
      </body>
    </html>
  );
}
