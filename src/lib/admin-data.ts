import { db } from "@/db";
import * as s from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import type { ProductInput } from "@/app/admin/actions";
/** Loads everything the product form needs. */
export async function productFormData(id?: number) {
  const [cats, cols] = await Promise.all([db.select().from(s.categories).orderBy(asc(s.categories.position)), db.select().from(s.collections).orderBy(asc(s.collections.position))]);
  // A new product goes live when saved; pick "draft" in the form to keep it off the site.
  let initial: ProductInput = { slug: "", nameEn: "", nameBn: "", shortEn: "", shortBn: "", descEn: "", descBn: "", careEn: "", careBn: "", categoryId: cats[0]?.id ?? null, collectionId: null, price: 0, oldPrice: null, sku: "", tags: "", status: "active", featured: false, isNew: true, bestseller: false, colors: [], images: [], variants: ["S", "M", "L", "XL", "2XL"].map((size) => ({ size, stock: 10 })) };
  if (id) {
    const [p] = await db.select().from(s.products).where(eq(s.products.id, id));
    if (!p) return null;
    const [imgs, vars] = await Promise.all([db.select().from(s.productImages).where(eq(s.productImages.productId, id)).orderBy(asc(s.productImages.position)), db.select().from(s.productVariants).where(eq(s.productVariants.productId, id)).orderBy(asc(s.productVariants.id))]);
    initial = { id: p.id, slug: p.slug, nameEn: p.nameEn, nameBn: p.nameBn, shortEn: p.shortEn, shortBn: p.shortBn, descEn: p.descEn, descBn: p.descBn, careEn: p.careEn, careBn: p.careBn, categoryId: p.categoryId, collectionId: p.collectionId, price: p.price, oldPrice: p.oldPrice, sku: p.sku, tags: p.tags, status: p.status, featured: p.featured, isNew: p.isNew, bestseller: p.bestseller, colors: p.colors, images: imgs.map((i) => ({ url: i.url, type: i.type })), variants: vars.map((v) => ({ size: v.size, stock: v.stock })) };
  }
  return { initial, categories: cats.map((c) => ({ id: c.id, name: c.nameEn })), collections: cols.map((c) => ({ id: c.id, name: c.titleEn })) };
}
