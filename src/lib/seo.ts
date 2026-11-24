import type { Metadata } from "next";
import { getContent } from "./content";
import type { Locale } from "./config";
/** Per-page metadata with OG + hreflang alternates. Text comes from the content registry (seo.{page}.*). */
export async function pageMeta(locale: Locale, page: string, path: string, o: { title?: string; description?: string; image?: string } = {}): Promise<Metadata> {
  const c = await getContent(locale);
  const title = o.title || c(`seo.${page}.title`);
  const description = o.description || c(`seo.${page}.description`);
  const image = o.image || c(`seo.${page}.og`) || "/images/editorial.jpg";
  return {
    title, description,
    alternates: { canonical: `/${locale}${path}`, languages: { en: `/en${path}`, bn: `/bn${path}`, "x-default": `/en${path}` } },
    openGraph: { title, description, images: [image], locale: locale === "bn" ? "bn_BD" : "en_US", type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
