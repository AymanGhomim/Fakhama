import Link from "next/link";
import Script from "next/script";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getService, serviceDetails } from "../../services";
import { getCmsSettings, getPublicService } from "../../../lib/cms";

export function generateStaticParams() {
  return serviceDetails.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublicService(slug) ?? getService(slug);
  if (!service) return { title: "الخدمة غير موجودة" };
  return {
    title: `${service.title} بالرياض | دهانات وديكورات فخامة`,
    description: service.summary,
    ...(process.env.NEXT_PUBLIC_SITE_URL ? { alternates: { canonical: `/service/${service.slug}` } } : {}),
    openGraph: {
      title: `${service.title} بالرياض`,
      description: service.summary,
      ...(process.env.NEXT_PUBLIC_SITE_URL ? { images: [`/img/${service.image}`] } : {}),
    },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getPublicService(slug) ?? getService(slug);
  if (!service) notFound();
  const settings = await getCmsSettings();
  const message = `السلام عليكم، أرغب في عرض سعر لخدمة: ${service.title}. الموقع: الرياض.`;
  const quoteUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`;
  const phone = settings.phone.replace(/[^+\d]/g, "");

  return <>
    <Script src="/js/theme.js" strategy="afterInteractive" />
    <header className="site-header scrolled service-page-header">
      <div className="container header-inner">
        <Link href="/#home" className="logo" aria-label="دهانات وديكورات فخامة">
          <span className="service-logo-mark" aria-hidden="true">ف</span>
          <span>فخامة<small>دهانات وديكورات الرياض</small></span>
        </Link>
        <nav className="service-page-nav" aria-label="التنقل الرئيسي">
          <Link href="/#services">الخدمات</Link>
          <Link href="/#color-studio">الألوان</Link>
          <Link href="/#projects">أعمالنا</Link>
          <Link href="/#contact">تواصل معنا</Link>
        </nav>
        <button className="theme-toggle" type="button" aria-label="التبديل للوضع الداكن" title="الوضع الداكن"><span aria-hidden="true">☾</span></button>
        <a className="btn btn-gold btn-sm service-header-cta" href={quoteUrl} target="_blank" rel="noopener noreferrer">اطلب عرض سعر</a>
      </div>
    </header>
    <main className="service-detail-page">
    <div className="container">
      <nav className="service-breadcrumb" aria-label="مسار الصفحة">
        <Link href="/#home">الرئيسية</Link><span aria-hidden="true">/</span><Link href="/#services">الخدمات</Link><span aria-hidden="true">/</span><span>{service.title}</span>
      </nav>
      <section className="service-detail-hero">
        <div className="service-detail-copy">
          <p className="service-detail-badge"><span aria-hidden="true">✦</span> خدمة متخصصة في الرياض</p>
          <h1>{service.title}</h1>
          <p className="service-detail-summary">{service.summary}</p>
          <p className="service-detail-description">{service.description}</p>
          <div className="service-detail-highlights">
            <span><b aria-hidden="true">✓</b> معاينة حسب الموعد</span>
            <span><b aria-hidden="true">✓</b> عرض سعر واضح</span>
            <span><b aria-hidden="true">✓</b> تنفيذ حسب احتياجك</span>
          </div>
          <div className="service-detail-actions">
            <a className="btn btn-gold btn-lg" href={quoteUrl} target="_blank" rel="noopener noreferrer">اطلب عرض سعر عبر واتساب</a>
            <a className="btn service-call-btn" href={`tel:${phone}`}>اتصل بنا</a>
          </div>
        </div>
        <div className="service-detail-image"><img src={`/img/${service.image}`} alt={service.title} width="900" height="620" fetchPriority="high" /></div>
      </section>
      <section className="service-detail-content">
        <div className="service-detail-panel">
          <p className="kicker">تفاصيل الخدمة</p>
          <h2>إيش تشمل خدمة {service.title}؟</h2>
          <ul className="service-benefits">{service.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
        </div>
        <div className="service-detail-panel service-steps-panel">
          <p className="kicker">خطوات العمل</p>
          <h2>من المعاينة إلى التنفيذ</h2>
          <ol className="service-steps">{service.steps.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol>
        </div>
      </section>
      <section className="service-price-note">
        <span className="service-price-icon" aria-hidden="true">ر.س</span>
        <div><h2>كيف نحدد تكلفة الخدمة؟</h2><p>تتحدد التكلفة بعد معرفة مساحة الموقع وحالته والخامات والتفاصيل المطلوبة. أرسل صورًا أو وصفًا للمشروع على واتساب لنبدأ بتقدير مناسب.</p></div>
      </section>
      <aside className="service-bottom-cta">
        <div><h2>تحتاج عرض سعر لخدمة {service.title}؟</h2><p>أرسل لنا تفاصيل المكان والخدمة على واتساب ونرتب معك المعاينة.</p></div>
        <a className="btn btn-gold btn-lg" href={quoteUrl} target="_blank" rel="noopener noreferrer">تواصل واطلب عرض السعر</a>
      </aside>
    </div>
    </main>
    <a href={`tel:${phone}`} className="call-float" aria-label={`اتصل بنا على ${settings.phone}`}>
      <svg viewBox="0 0 24 24" width="27" height="27" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z"/></svg>
    </a>
    <footer className="site-footer service-page-footer">
      <div className="container service-page-footer-inner">
        <div><strong>دهانات وديكورات فخامة</strong><p>خدمات دهانات وديكور وتشطيب في الرياض.</p></div>
        <div className="service-page-footer-links"><Link href="/#services">كل الخدمات</Link><Link href="/#contact">تواصل معنا</Link><a href={`tel:${phone}`}>{settings.phone}</a></div>
      </div>
      <div className="footer-bottom"><p>© 2026 دهانات وديكورات فخامة — جميع الحقوق محفوظة</p></div>
    </footer>
  </>;
}
