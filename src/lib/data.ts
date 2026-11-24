/** Storefront data access. Products are loaded per request and filtered in memory (boutique-size catalog). */
import { cache } from "react";
import { db } from "@/db";
import * as s from "@/db/schema";
import { and, eq, isNull, desc, asc, inArray } from "drizzle-orm";
import type { Locale } from "./config";
import { ensureSeeded } from "./seed";

export type ProductCard = {
  id: number; slug: string; name: string; nameAlt: string; short: string; price: number; oldPrice: number | null;
  categorySlug: string; categoryName: string; collectionSlug: string; front: string; back: string; hanger: string;
  gallery: string[]; sizes: { size: string; stock: number }[]; colors: { name: string; hex: string }[];
  isNew: boolean; bestseller: boolean; featured: boolean; totalStock: number; createdAt: string;
};
export type ProductDetail = ProductCard & { desc: string; care: string; sku: string };

const L = (en: string, bn: string, locale: Locale) => (locale === "bn" && bn ? bn : en);

export const getAllProducts = cache(async (locale: Locale): Promise<ProductDetail[]> => {
  await ensureSeeded();
  const [prods, imgs, vars, cats, cols] = await Promise.all([
    db.select().from(s.products).where(and(eq(s.products.status, "active"), isNull(s.products.deletedAt))).orderBy(desc(s.products.createdAt)),
    db.select().from(s.productImages).orderBy(asc(s.productImages.position)),
    db.select().from(s.productVariants).orderBy(asc(s.productVariants.id)),
    db.select().from(s.categories), db.select().from(s.collections),
  ]);
  return prods.map((p) => {
    const im = imgs.filter((i) => i.productId === p.id);
    const pick = (t: string) => im.find((i) => i.type === t)?.url;
    const front = pick("front") || im[0]?.url || "";
    const sizes = vars.filter((v) => v.productId === p.id).map((v) => ({ size: v.size, stock: v.stock }));
    const cat = cats.find((c) => c.id === p.categoryId);
    return {
      id: p.id, slug: p.slug, name: L(p.nameEn, p.nameBn, locale), short: L(p.shortEn, p.shortBn, locale),
      // The other locale's name, so a Bangla query works on /en (and the reverse).
      nameAlt: locale === "bn" ? p.nameEn : p.nameBn || p.nameEn,
      desc: L(p.descEn, p.descBn, locale), care: L(p.careEn, p.careBn, locale), sku: p.sku,
      price: p.price, oldPrice: p.oldPrice && p.oldPrice > p.price ? p.oldPrice : null,
      categorySlug: cat?.slug || "", categoryName: cat ? L(cat.nameEn, cat.nameBn, locale) : "",
      collectionSlug: cols.find((c) => c.id === p.collectionId)?.slug || "",
      front, back: pick("back") || im[1]?.url || front, hanger: pick("hanger") || front,
      gallery: im.filter((i) => i.type === "gallery").map((i) => i.url),
      sizes, colors: (p.colors || []).map((c) => ({ name: L(c.name, c.nameBn || "", locale), hex: c.hex })),
      isNew: p.isNew, bestseller: p.bestseller, featured: p.featured, totalStock: sizes.reduce((a, b) => a + b.stock, 0),
      createdAt: p.createdAt.toISOString(),
    };
  });
});
/** Strip heavy fields for client components. */
export const toCard = (p: ProductDetail): ProductCard => { const { desc: _d, care: _c, sku: _s, ...rest } = p; void _d; void _c; void _s; return rest; };

export const getCategories = cache(async (locale: Locale) => {
  await ensureSeeded();
  const rows = await db.select().from(s.categories).orderBy(asc(s.categories.position));
  return rows.map((c) => ({ id: c.id, slug: c.slug, name: L(c.nameEn, c.nameBn, locale), image: c.image }));
});
export const getCollections = cache(async (locale: Locale) => {
  await ensureSeeded();
  const rows = await db.select().from(s.collections).orderBy(asc(s.collections.position));
  return rows.map((c) => ({ id: c.id, slug: c.slug, title: L(c.titleEn, c.titleBn, locale), desc: L(c.descEn, c.descBn, locale), banner: c.banner }));
});
export const getJournal = cache(async (locale: Locale) => {
  await ensureSeeded();
  const rows = await db.select().from(s.journalPosts).orderBy(desc(s.journalPosts.publishedAt));
  return rows.map((j) => ({ slug: j.slug, title: L(j.titleEn, j.titleBn, locale), excerpt: L(j.excerptEn, j.excerptBn, locale), body: L(j.bodyEn, j.bodyBn, locale), cover: j.cover, date: j.publishedAt.toISOString() }));
});
export const getTestimonials = cache(async (locale: Locale) => {
  const rows = await db.select().from(s.testimonials);
  return rows.map((t) => ({ id: t.id, name: L(t.nameEn, t.nameBn, locale), quote: L(t.quoteEn, t.quoteBn, locale), location: t.location, rating: t.rating }));
});
export async function getOrder(orderNumber: string) {
  const [o] = await db.select().from(s.orders).where(eq(s.orders.orderNumber, orderNumber));
  if (!o) return null;
  const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id));
  return { ...o, items };
}
export async function getProductsByIds(ids: number[], locale: Locale) {
  const all = await getAllProducts(locale);
  if (!ids.length) return [];
  return ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as ProductDetail[];
}
export { inArray };
