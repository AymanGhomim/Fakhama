import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicArticle } from "../../../lib/cms";

export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicArticle(slug);
  if (!article) return { title: "المقال غير موجود | فخامة" };
  return { title: `${article.title} | فخامة`, description: article.excerpt, ...(process.env.NEXT_PUBLIC_SITE_URL ? { alternates: { canonical: `/articles/${article.slug}` } } : {}) };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublicArticle(slug);
  if (!article) notFound();
  const paragraphs = String(article.content ?? "").split(/\n{2,}/).filter(Boolean);
  return <main className="article-detail-page" dir="rtl"><div className="container article-detail-container">
    <nav className="service-breadcrumb" aria-label="مسار الصفحة"><Link href="/">الرئيسية</Link><span>/</span><Link href="/#articles">المقالات</Link><span>/</span><span>{article.title}</span></nav>
    <article className="article-detail-card"><header><span className="article-tag">{article.category}</span><h1>{article.title}</h1><p>{article.excerpt}</p><div className="article-detail-meta">{article.author}{article.published_at?` · ${new Date(article.published_at).toLocaleDateString("ar-SA")}`:""}</div></header>
      {article.image_url&&<img className="article-detail-image" src={article.image_url} alt={article.title} width="1200" height="700" />}
      <div className="article-detail-body">{paragraphs.map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>
    </article>
  </div></main>;
}
