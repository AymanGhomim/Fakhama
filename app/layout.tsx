import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const metadata: Metadata = {
  title: "معلم دهانات بالرياض | دهانات وديكورات فخامة",
  description: "دهانات وديكورات بالرياض: دهانات داخلية وخارجية، جبس بورد، بديل رخام وخشب، فوم وورق جدران. اطلب معاينة وعرض سعر.",
  keywords: ["معلم دهانات بالرياض", "دهانات الرياض", "جبس بورد بالرياض", "بديل رخام", "ديكورات فوم", "ورق جدران", "دهان ايبوكسي", "صباغ بالرياض"],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  ...(siteUrl ? { metadataBase: new URL(siteUrl), alternates: { canonical: "/" } } : {}),
  openGraph: { type: "website", locale: "ar_SA", title: "معلم دهانات بالرياض | دهانات وديكورات فخامة", description: "دهانات وديكورات وجبس بورد وبديل رخام وخشب في الرياض.", ...(siteUrl ? { url: siteUrl, images: ["/img/hero.jpg"] } : {}) },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
