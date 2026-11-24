import { db } from "@/db";
import * as s from "@/db/schema";
import { asc, isNull } from "drizzle-orm";
import { CollectionsManager } from "@/components/admin/Managers";
export default async function Collections() {
  const [cols, cats, prods] = await Promise.all([db.select().from(s.collections).orderBy(asc(s.collections.position)), db.select().from(s.categories).orderBy(asc(s.categories.position)), db.select({ id: s.products.id, name: s.products.nameEn, collectionId: s.products.collectionId }).from(s.products).where(isNull(s.products.deletedAt))]);
  return <CollectionsManager collections={cols.map((c) => ({ ...c, productIds: prods.filter((p) => p.collectionId === c.id).map((p) => p.id) }))} categories={cats} products={prods} />;
}
