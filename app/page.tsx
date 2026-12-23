import Script from "next/script";
import { siteContent } from "./site-content";

const businessSchema = {
  "@context": "https://schema.org",
  "@type": "HomeAndConstructionBusiness",
  name: "دهانات وديكورات فخامة",
  telephone: "+967737446671",
  areaServed: { "@type": "City", name: "الرياض" },
  address: { "@type": "PostalAddress", addressLocality: "الرياض", addressCountry: "SA" },
  ...(process.env.NEXT_PUBLIC_SITE_URL ? { url: process.env.NEXT_PUBLIC_SITE_URL } : {}),
};

export default function Home() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }} />
    <main suppressHydrationWarning dangerouslySetInnerHTML={{ __html: siteContent }} />
    <Script src="/js/theme.js" strategy="afterInteractive" />
    <Script src="/js/main.js" strategy="afterInteractive" />
    <Script src="/js/motion.js" strategy="afterInteractive" />
  </>;
}
