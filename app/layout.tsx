import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import { getCmsSettings } from "../lib/cms";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCmsSettings();
  return {
  title: settings.seoTitle,
  description: settings.seoDescription,
  keywords: ["معلم دهانات بالرياض", "دهانات الرياض", "جبس بورد بالرياض", "بديل رخام", "ديكورات فوم", "ورق جدران", "دهان ايبوكسي", "صباغ بالرياض"],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  ...(siteUrl ? { metadataBase: new URL(siteUrl), alternates: { canonical: "/" } } : {}),
  openGraph: { type: "website", locale: "ar_SA", title: settings.seoTitle, description: settings.seoDescription, ...(siteUrl ? { url: siteUrl, images: ["/img/client-gray-room.jpg"] } : {}) },
  };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getCmsSettings();
  const themeStyle = {
    "--brand-emerald": settings.emerald,
    "--brand-cream": settings.cream,
    "--brand-beige": settings.beige,
  } as CSSProperties;
  return <html lang="ar" dir="rtl"><body style={themeStyle}>{children}</body></html>;
}
