import { z } from "zod";

const shortText = z.string().trim().min(1).max(240);
const longText = z.string().trim().max(12000).default("");
const url = z.string().trim().max(2048).refine((value) => !value || value.startsWith("/") || /^https:\/\//i.test(value), "استخدم رابط HTTPS أو مسار صورة محلي.").default("");
const imageFields = { image_url: url, published: z.boolean().default(false), sort_order: z.number().int().min(0).max(100000).default(0) };

export const resourceSchemas = {
  services: z.object({ slug: z.string().trim().min(1).max(90).regex(/^[a-z0-9-]+$/), title: shortText, summary: z.string().trim().max(500).default(""), description: longText, benefits: z.array(z.string().trim().min(1).max(240)).max(20).default([]), steps: z.array(z.string().trim().min(1).max(240)).max(20).default([]), ...imageFields }),
  projects: z.object({ title: shortText, category: z.enum(["paint","gypsum","decor","epoxy","other"]), description: z.string().trim().max(1500).default(""), featured: z.boolean().default(false), ...imageFields }),
  articles: z.object({ slug: z.string().trim().min(1).max(90).regex(/^[a-z0-9-]+$/), title: shortText, category: z.string().trim().max(80).default("نصائح"), excerpt: z.string().trim().max(700).default(""), content: longText, author: z.string().trim().max(100).default("فخامة"), published_at: z.string().datetime().nullable().default(null), ...imageFields }),
  testimonials: z.object({ quote: z.string().trim().min(5).max(1200), author: shortText, rating: z.number().int().min(1).max(5).default(5), published: z.boolean().default(false), sort_order: z.number().int().min(0).max(100000).default(0) }),
  faqs: z.object({ question: shortText, answer: z.string().trim().min(2).max(3000), published: z.boolean().default(false), sort_order: z.number().int().min(0).max(100000).default(0) }),
} as const;

export type AdminResource = keyof typeof resourceSchemas;
export type CmsAdminResource = AdminResource | "contact_requests";
export function isAdminResource(value: string): value is CmsAdminResource { return value === "contact_requests" || value in resourceSchemas; }

const settingsSchema = z.object({
  siteName: shortText,
  phone: z.string().trim().min(7).max(30).regex(/^[+\d\s()-]+$/),
  whatsapp: z.string().trim().min(7).max(24).regex(/^\d+$/),
  email: z.string().trim().max(254).refine((value) => !value || z.string().email().safeParse(value).success),
  address: z.string().trim().max(300),
  instagram: url,
  heroBadge: z.string().trim().max(180),
  heroTitle: z.string().trim().min(1).max(220),
  heroSubtitle: z.string().trim().max(800),
  heroPrimaryCta: z.string().trim().max(80),
  heroSecondaryCta: z.string().trim().max(80),
  colorTitle: z.string().trim().max(180),
  colorSubtitle: z.string().trim().max(500),
  servicesTitle: z.string().trim().max(180),
  servicesSubtitle: z.string().trim().max(500),
  projectsTitle: z.string().trim().max(180),
  whyTitle: z.string().trim().max(180),
  testimonialsTitle: z.string().trim().max(180),
  articlesTitle: z.string().trim().max(180),
  faqTitle: z.string().trim().max(180),
  contactTitle: z.string().trim().max(180),
  seoTitle: z.string().trim().max(180),
  seoDescription: z.string().trim().max(500),
  emerald: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  cream: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  beige: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sections: z.record(z.string(), z.boolean()).default({}),
});
export function validateSettings(input: unknown) { return settingsSchema.safeParse(input); }
