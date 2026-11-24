import { db } from "@/db";
import * as s from "@/db/schema";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getSettings } from "@/lib/content";
import { ContentEditor } from "@/components/admin/ContentEditor";
export default async function ContentPage() {
  const [rows, { home, nav }, prods, imgs, journal, testimonials] = await Promise.all([
    db.select().from(s.content), getSettings(), db.select().from(s.products).where(and(isNull(s.products.deletedAt), eq(s.products.status, "active"))).orderBy(asc(s.products.id)),
    db.select().from(s.productImages), db.select().from(s.journalPosts).orderBy(desc(s.journalPosts.publishedAt)), db.select().from(s.testimonials).orderBy(asc(s.testimonials.id)),
  ]);
  const overrides = Object.fromEntries(rows.map((r) => [r.key, { en: r.en, bn: r.bn }]));
  const products = prods.map((p) => ({ id: p.id, name: p.nameEn, featured: p.featured, thumb: imgs.find((i) => i.productId === p.id && i.type === "front")?.url || "" }));
  return <ContentEditor overrides={overrides} home={home} nav={nav} products={products} journal={journal.map(({ publishedAt: _p, ...j }) => { void _p; return j; })} testimonials={testimonials} />;
}
