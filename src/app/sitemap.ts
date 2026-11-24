import type { MetadataRoute } from "next";
import { getAllProducts, getCollections, getJournal } from "@/lib/data";
export const dynamic = "force-dynamic";
/** Public sitemap (both locales). Admin is excluded. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL || "http://localhost:3000";
  const [products, cols, posts] = await Promise.all([getAllProducts("en"), getCollections("en"), getJournal("en")]);
  const paths = ["", "/shop", "/collections", "/lookbook", "/about", "/journal", "/contact", "/pages/shipping", "/pages/size-guide", "/pages/privacy", "/pages/terms", "/pages/faq",
    ...products.map((p) => `/product/${p.slug}`), ...cols.map((c) => `/collections/${c.slug}`), ...posts.map((p) => `/journal/${p.slug}`)];
  return paths.flatMap((p) => ["en", "bn"].map((l) => ({ url: `${base}/${l}${p}`, lastModified: new Date(), alternates: { languages: { en: `${base}/en${p}`, bn: `${base}/bn${p}` } } })));
}
