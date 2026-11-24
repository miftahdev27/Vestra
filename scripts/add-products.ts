/**
 * Adds the extra catalogue products (src/lib/catalog.ts) to an existing database.
 * Safe to run repeatedly — products are keyed by slug and skipped when present.
 *
 * Usage: npx tsx scripts/add-products.ts
 */
import "dotenv/config";
import { db } from "../src/db";
import * as s from "../src/db/schema";
import { EXTRA_PRODUCTS, slugify } from "../src/lib/catalog";
import { sql } from "drizzle-orm";

async function main() {
  const cats = await db.select().from(s.categories);
  const cols = await db.select().from(s.collections);
  if (!cats.length) throw new Error("No categories found — run the seed first.");
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? cats[0].id;
  const colId = (slug: string) => cols.find((c) => c.slug === slug)?.id ?? cols[0]?.id ?? null;

  const existing = new Set((await db.select({ slug: s.products.slug }).from(s.products)).map((r) => r.slug));
  let added = 0;

  for (let i = 0; i < EXTRA_PRODUCTS.length; i++) {
    const e = EXTRA_PRODUCTS[i];
    const slug = slugify(e.name);
    if (existing.has(slug)) continue;
    const [p] = await db.insert(s.products).values({
      slug, nameEn: e.name, nameBn: e.nameBn, shortEn: e.shortEn, shortBn: e.shortBn,
      descEn: e.descEn, descBn: e.descBn, careEn: e.careEn, careBn: e.careBn,
      categoryId: catId(e.category), collectionId: colId(e.collection), price: e.price, oldPrice: e.oldPrice,
      sku: `VS-${String(100 + i + 1).padStart(3, "0")}`,
      tags: [e.category, e.garment, e.collection].join(","), status: "active",
      featured: !!e.featured, isNew: !!e.isNew, bestseller: !!e.bestseller,
      colors: e.colors.map(([n, nb, hex]) => ({ name: n, nameBn: nb, hex: `#${hex}` })),
      createdAt: new Date(Date.now() - (EXTRA_PRODUCTS.length - i) * 3600000),
    }).returning();
    const hex = e.colors[0][2].toLowerCase();
    await db.insert(s.productImages).values([
      { productId: p.id, url: `/garment/${e.garment}-${hex}-front.svg`, type: "front", position: 0 },
      { productId: p.id, url: `/garment/${e.garment}-${hex}-back.svg`, type: "back", position: 1 },
      { productId: p.id, url: `/garment/${e.garment}-${hex}-front.svg`, type: "hanger", position: 2 },
      ...(e.colors[1] ? [{ productId: p.id, url: `/garment/${e.garment}-${e.colors[1][2].toLowerCase()}-front.svg`, type: "gallery", position: 3 }] : []),
    ]);
    const sizes = e.category === "accessories" ? ["One Size"] : ["S", "M", "L", "XL", "2XL"];
    await db.insert(s.productVariants).values(sizes.map((size, k) => ({ productId: p.id, size, stock: (i + k) % 7 === 3 ? 0 : ((i * 3 + k * 5) % 24) + 1 })));
    existing.add(slug);
    added++;
  }

  await db.insert(s.activityLog).values({ action: "add-products", entity: "products", details: `${added} products added from catalogue` });
  const [{ n }] = (await db.execute(sql`select count(*)::int as n from products where deleted_at is null`)).rows as { n: number }[];
  console.log(`[catalog] added ${added} products · ${n} active products in total`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
