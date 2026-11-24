import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/config";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
const PAGES = ["shipping", "size-guide", "privacy", "terms", "faq"];
type Props = { params: Promise<{ locale: Locale; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params; if (!PAGES.includes(slug)) return {};
  const c = await getContent(locale); return pageMeta(locale, "home", `/pages/${slug}`, { title: `${c(`pages.${slug}.title`)} — VESTRA` });
}
export default async function InfoPage({ params }: Props) {
  const { locale, slug } = await params; if (!PAGES.includes(slug)) notFound();
  const c = await getContent(locale);
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-20">
      <h1 className="h-1">{c(`pages.${slug}.title`)}</h1>
      <div className="rich mt-12" dangerouslySetInnerHTML={{ __html: c(`pages.${slug}.body`) }} />
    </div>
  );
}
