import { db } from "@/db";
import * as s from "@/db/schema";
import { desc } from "drizzle-orm";
export const dynamic = "force-dynamic";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
export default async function MediaPage() {
  const [items, imgs, prods, content, cols, cats, settings, journal] = await Promise.all([
    db.select().from(s.media).orderBy(desc(s.media.id)), db.select().from(s.productImages), db.select({ id: s.products.id, name: s.products.nameEn }).from(s.products),
    db.select().from(s.content), db.select().from(s.collections), db.select().from(s.categories), db.select().from(s.settings), db.select().from(s.journalPosts),
  ]);
  const settingsJson = settings.map((r) => [r.key, JSON.stringify(r.value)] as const);
  const usedIn = (url: string) => [
    ...imgs.filter((i) => i.url === url).map((i) => `Product: ${prods.find((p) => p.id === i.productId)?.name} (${i.type})`),
    ...content.filter((c) => c.en.includes(url) || c.bn.includes(url)).map((c) => `Content: ${c.key}`),
    ...cols.filter((c) => c.banner === url).map((c) => `Collection: ${c.titleEn}`), ...cats.filter((c) => c.image === url).map((c) => `Category: ${c.nameEn}`),
    ...journal.filter((j) => j.cover === url || j.bodyEn.includes(url)).map((j) => `Journal: ${j.titleEn}`),
    ...settingsJson.filter(([, v]) => v.includes(url)).map(([k]) => `Settings: ${k}`),
  ];
  return <MediaLibrary items={items.map((m) => ({ ...m, createdAt: m.createdAt.toISOString(), usedIn: usedIn(m.url) }))} />;
}
