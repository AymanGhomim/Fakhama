import { createSupabasePublicClient } from "./supabase/public";
import { serviceDetails, type ServiceDetail } from "../app/services";
import { validateSettings } from "./admin-validation";

export type CmsSettings = {
  siteName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  colorTitle: string;
  colorSubtitle: string;
  servicesTitle: string;
  servicesSubtitle: string;
  projectsTitle: string;
  whyTitle: string;
  testimonialsTitle: string;
  articlesTitle: string;
  faqTitle: string;
  contactTitle: string;
  seoTitle: string;
  seoDescription: string;
  emerald: string;
  cream: string;
  beige: string;
  sections: Record<string, boolean>;
};

export const defaultCmsSettings: CmsSettings = {
  siteName: "دهانات وديكورات فخامة",
  phone: "+967 737 446 671",
  whatsapp: "967737446671",
  email: "",
  address: "الرياض، المملكة العربية السعودية",
  instagram: "",
  heroBadge: "الرقم 1 في دهانات الرياض منذ 2009",
  heroTitle: "نحوّل جدرانك إلى تحفة فنية",
  heroSubtitle: "أفضل معلم ومقاول دهانات بالرياض لتنفيذ كافة الديكورات والدهانات الأصلية — جودة تفوق التوقعات وبأفضل الأسعار.",
  heroPrimaryCta: "اطلب معاينة مجانية",
  heroSecondaryCta: "استكشف خدماتنا",
  colorTitle: "شاهد اللون على جدران بيتك",
  colorSubtitle: "اختار درجة وشوف معاينة تقريبية تساعدك تتخيل شكل الغرفة قبل التنفيذ.",
  servicesTitle: "حلول دهانات وديكور متكاملة تحت سقف واحد",
  servicesSubtitle: "من التأسيس حتى التسليم، فريقنا ينفذ كل التفاصيل بإتقان واحترافية.",
  projectsTitle: "أحدث مشاريعنا في الرياض",
  whyTitle: "لماذا يختارنا مئات العملاء في الرياض؟",
  testimonialsTitle: "ماذا يقول عملاؤنا؟",
  articlesTitle: "مقالات تهمك قبل ما تبدأ مشروعك",
  faqTitle: "عندك سؤال؟ غالباً أجبنا عليه",
  contactTitle: "معاينة مجانية وعرض سعر خلال 24 ساعة",
  seoTitle: "معلم دهانات بالرياض | دهانات وديكورات فخامة",
  seoDescription: "دهانات وديكورات بالرياض: دهانات داخلية وخارجية، جبس بورد، بديل رخام وخشب، فوم وورق جدران.",
  emerald: "#164c3c",
  cream: "#f0d56f",
  beige: "#f3f0e8",
  sections: { hero: true, colorStudio: true, services: true, projects: true, why: true, testimonials: true, articles: true, faq: true, contact: true },
};

export type CmsEntry = Record<string, unknown> & { id: string; sort_order?: number; published?: boolean };
const tableNames = ["services", "projects", "articles", "testimonials", "faqs", "contact_requests"] as const;
export type CmsResource = typeof tableNames[number];

export async function getCmsSettings(): Promise<CmsSettings> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return defaultCmsSettings;
  const { data, error } = await supabase.from("site_settings").select("settings").eq("id", 1).maybeSingle();
  if (error || !data?.settings || typeof data.settings !== "object") return defaultCmsSettings;
  const merged = { ...defaultCmsSettings, ...(data.settings as Partial<CmsSettings>) };
  const validated = validateSettings(merged);
  return validated.success ? validated.data : defaultCmsSettings;
}

export async function getPublicEntries(resource: Exclude<CmsResource,"contact_requests">) {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [] as CmsEntry[];
  const orderColumn = resource === "articles" ? "published_at" : "sort_order";
  const { data, error } = await supabase.from(resource).select("*").eq("published", true).order(orderColumn, { ascending: resource !== "articles", nullsFirst: false });
  if (error) return [] as CmsEntry[];
  return (data ?? []) as CmsEntry[];
}

export async function getPublicService(slug: string): Promise<ServiceDetail | null> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return serviceDetails.find((service) => service.slug === slug) ?? null;
  const { data, error } = await supabase.from("services").select("slug,title,image_url,summary,description,benefits,steps").eq("slug", slug).eq("published", true).maybeSingle();
  if (error) return serviceDetails.find((service) => service.slug === slug) ?? null;
  if (!data) return null;
  return {
    slug: data.slug, title: data.title, image: data.image_url || "client-gray-room.jpg", summary: data.summary || "",
    description: data.description || "", benefits: Array.isArray(data.benefits) ? data.benefits : [], steps: Array.isArray(data.steps) ? data.steps : [],
  };
}

export async function getPublicArticle(slug: string) {
  const supabase = createSupabasePublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("articles").select("slug,title,category,excerpt,content,image_url,author,published_at").eq("slug", slug).eq("published", true).maybeSingle();
  if (error || !data) return null;
  return data;
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[character]!);
}
function imageUrl(value: unknown) { return escapeHtml(typeof value === "string" && value ? value : "/img/client-gray-room.jpg"); }
function wrapBetween(html: string, start: string, end: string, content: string) {
  const from = html.indexOf(start);
  if (from < 0) return html;
  const contentStart = from + start.length;
  const to = html.indexOf(end, contentStart);
  if (to < 0) return html;
  return html.slice(0, contentStart) + content + html.slice(to);
}
function replaceAfterMarker(html: string, marker: string, end: string, replacement: string) {
  return wrapBetween(html, marker, end, replacement);
}
function replaceInsideSection(html: string, className: string, heading: string, subtitle?: string) {
  const marker = `<section class="section ${className}`;
  const start = html.indexOf(marker);
  if (start < 0) return html;
  const end = html.indexOf("</section>", start);
  if (end < 0) return html;
  let section = html.slice(start, end);
  section = section.replace(/(<h2[^>]*>)[\s\S]*?(<\/h2>)/, (_match, open, close) => `${open}${escapeHtml(heading)}${close}`);
  if (subtitle) section = section.replace(/(<p class="section-sub">)[\s\S]*?(<\/p>)/, (_match, open, close) => `${open}${escapeHtml(subtitle)}${close}`);
  return html.slice(0, start) + section + html.slice(end);
}
function asList(value: unknown) { return Array.isArray(value) ? value.map(String) : []; }

export async function getRenderedHomeContent(staticHtml: string) {
  const settings = await getCmsSettings();
  let html = staticHtml;
  const phoneDigits = settings.phone.replace(/[^+\d]/g, "");
  const whatsappDigits = settings.whatsapp.replace(/\D/g, "");
  html = html.replace(/(<p class="hero-badge reveal">)[\s\S]*?(<\/p>)/, (_match, open, close) => `${open}${escapeHtml(settings.heroBadge)}${close}`);
  html = html.replace(/<h1 class="reveal">[\s\S]*?<\/h1>/, `<h1 class="reveal">${escapeHtml(settings.heroTitle)}</h1>`);
  html = html.replace(/(<p class="hero-sub reveal">)[\s\S]*?(<\/p>)/, (_match, open, close) => `${open}${escapeHtml(settings.heroSubtitle)}${close}`);
  html = html.replace(/(class="btn btn-gold btn-lg"[^>]*>)[\s\S]*?(<\/a>)/, (_match, open, close) => `${open}${escapeHtml(settings.heroPrimaryCta)}${close}`);
  html = html.replace(/(class="btn btn-outline btn-lg"[^>]*>)[\s\S]*?(<\/a>)/, (_match, open, close) => `${open}${escapeHtml(settings.heroSecondaryCta)}${close}`);
  html = replaceInsideSection(html,"color-studio",settings.colorTitle,settings.colorSubtitle);
  html = replaceInsideSection(html,"services",settings.servicesTitle,settings.servicesSubtitle);
  html = replaceInsideSection(html,"projects",settings.projectsTitle);
  html = replaceInsideSection(html,"why",settings.whyTitle);
  html = replaceInsideSection(html,"testimonials",settings.testimonialsTitle);
  html = replaceInsideSection(html,"articles",settings.articlesTitle);
  html = replaceInsideSection(html,"faq",settings.faqTitle);
  const contactStart=html.indexOf('<section class="section contact');
  if(contactStart>=0){const contactEnd=html.indexOf("</section>",contactStart);if(contactEnd>contactStart){const contact=html.slice(contactStart,contactEnd).replace(/(<div class="contact-info">[\s\S]*?<h2>)[\s\S]*?(<\/h2>)/,(_match,open,close)=>`${open}${escapeHtml(settings.contactTitle)}${close}`);html=html.slice(0,contactStart)+contact+html.slice(contactEnd);}}
  html = html.replace(/tel:\+?\d[\d\s]*/g, `tel:${phoneDigits}`);
  html = html.replace(/href="https:\/\/wa\.me\/\d+"/g, `href="https://wa.me/${whatsappDigits}"`);
  html = html.replace(/https:\/\/wa\.me\/\d+/g, `https://wa.me/${whatsappDigits}`);
  html = html.replace(/<span class="phone-number" dir="ltr">[^<]*<\/span>/g, `<span class="phone-number" dir="ltr">${escapeHtml(settings.phone)}</span>`);
  html = html.replace(/<li>📍[^<]*<\/li>/, `<li>📍 ${escapeHtml(settings.address)}</li>`);
  html = html.replace(/(<form class="contact-form" id="contactForm"[^>]*>)/, (_match, open) => `${open}<input type="hidden" name="whatsapp" value="${whatsappDigits}" /><label class="contact-honeypot" aria-hidden="true">اترك هذا الحقل فارغًا<input type="text" name="website" tabindex="-1" autocomplete="off" /></label>`);
  if (settings.email) html = html.replace(/(<ul class="contact-list">)/, `$1<li><a href="mailto:${escapeHtml(settings.email)}">✉️ ${escapeHtml(settings.email)}</a></li>`);
  if (settings.instagram) html = html.replace(/(<ul class="contact-list">)/, `$1<li><a href="${escapeHtml(settings.instagram)}" target="_blank" rel="noopener">◎ إنستجرام</a></li>`);

  const services = await getPublicEntries("services");
  if (services.length) {
    const cards = services.map((entry) => {
      const title = escapeHtml(entry.title); const slug = escapeHtml(entry.slug); const summary = escapeHtml(entry.summary);
      const msg = encodeURIComponent(`السلام عليكم، أرغب في عرض سعر لخدمة: ${String(entry.title ?? "")}. الموقع: الرياض.`);
      return `<article class="service-card reveal"><div class="service-image"><img src="${imageUrl(entry.image_url)}" alt="${title}" loading="lazy"></div><h3>${title}</h3><p>${summary}</p><a class="service-link" href="/service/${slug}">التفاصيل وطلب عرض السعر ←</a><a class="cms-quote-link" href="https://wa.me/${whatsappDigits}?text=${msg}" target="_blank" rel="noopener">اطلب السعر عبر واتساب</a></article>`;
    }).join("");
    html = replaceAfterMarker(html, '<div class="services-grid" id="servicesGrid">', '</div>\n    </div>\n  </section>', cards);
  }

  const projects = await getPublicEntries("projects");
  if (projects.length) {
    const cards = projects.map((entry) => `<figure class="gallery-item reveal" data-cat="${escapeHtml(entry.category || "paint")}"><img src="${imageUrl(entry.image_url)}" alt="${escapeHtml(entry.title)}" loading="lazy"><figcaption>${escapeHtml(entry.title)}</figcaption></figure>`).join("");
    html = replaceAfterMarker(html, '<div class="gallery" id="gallery">', '</div>\n    </div>\n  </section>', cards);
  }
  const testimonials = await getPublicEntries("testimonials");
  if (testimonials.length) {
    const cards = testimonials.map((entry) => `<blockquote class="t-card reveal"><div class="stars" aria-label="${escapeHtml(entry.rating || 5)} من 5 نجوم">${"★".repeat(Math.max(1,Math.min(5,Number(entry.rating) || 5)))}</div><p>“${escapeHtml(entry.quote)}”</p><footer>${escapeHtml(entry.author)}</footer></blockquote>`).join("");
    html = replaceAfterMarker(html, '<div class="t-grid">', '</div>\n    </div>\n  </section>', cards);
  }
  const faqs = await getPublicEntries("faqs");
  if (faqs.length) {
    const cards = faqs.map((entry) => `<div class="faq-item reveal"><button class="faq-q" aria-expanded="false">${escapeHtml(entry.question)}</button><div class="faq-a"><p>${escapeHtml(entry.answer)}</p></div></div>`).join("");
    html = replaceAfterMarker(html, '<div class="faq-list" id="faqList">', '</div>\n    </div>\n  </section>', cards);
  }
  const articles = await getPublicEntries("articles");
  if (articles.length) {
    const cards = articles.map((entry) => `<a class="article-card-link" href="/articles/${escapeHtml(entry.slug)}"><article class="article-card reveal"><img src="${imageUrl(entry.image_url)}" alt="${escapeHtml(entry.title)}" loading="lazy"><div class="article-body"><span class="article-tag">${escapeHtml(entry.category || "مقال")}</span><h3>${escapeHtml(entry.title)}</h3><p>${escapeHtml(entry.excerpt)}</p><span class="article-meta">${escapeHtml(entry.author || settings.siteName)}</span></div></article></a>`).join("");
    html = replaceAfterMarker(html, '<div class="articles-grid">', '</div>\n    </div>\n  </section>', cards);
  }

  if (settings.sections.hero === false) html = html.replace(/<section class="hero"[\s\S]*?<\/section>/, "");
  const visibility: Record<string,string> = { colorStudio:"color-studio", services:"services", projects:"projects", why:"why", testimonials:"testimonials", articles:"articles", faq:"faq", contact:"contact" };
  for (const [key, className] of Object.entries(visibility)) {
    if (settings.sections[key] === false) html = html.replace(new RegExp(`<section class="section[^\"]*\\b${className}\\b[^\"]*"[\\s\\S]*?<\\/section>`), "");
  }
  return { html, settings };
}

export function htmlEscape(value: unknown) { return escapeHtml(value); }
export function normalizeList(value: unknown) { return asList(value); }
