import Script from "next/script";
import { siteContent } from "./site-content";
import { getRenderedHomeContent } from "../lib/cms";

export default async function Home() {
  const { html, settings } = await getRenderedHomeContent(siteContent);
  const businessSchema = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: settings.siteName,
    telephone: settings.phone.replace(/[^+\d]/g, ""),
    address: { "@type": "PostalAddress", addressLocality: "الرياض", addressCountry: "SA" },
    ...(process.env.NEXT_PUBLIC_SITE_URL ? { url: process.env.NEXT_PUBLIC_SITE_URL } : {}),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }} />
    <main suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
    <Script src="/js/theme.js" strategy="afterInteractive" />
    <Script src="/js/main.js" strategy="afterInteractive" />
    <Script src="/js/motion.js" strategy="afterInteractive" />
  </>;
}
