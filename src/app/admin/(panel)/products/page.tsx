import { db } from "@/db";
import * as s from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import { purgeTrash } from "@/app/admin/actions";
import { ProductsTable } from "@/components/admin/ProductsTable";
export default async function ProductsPage() {
  await purgeTrash();
  const [prods, imgs, vars, cats, undo] = await Promise.all([
    db.select().from(s.products).orderBy(desc(s.products.createdAt)), db.select().from(s.productImages).orderBy(asc(s.productImages.position)),
    db.select().from(s.productVariants), db.select().from(s.categories).orderBy(asc(s.categories.position)), db.select().from(s.undoStack).orderBy(desc(s.undoStack.id)).limit(1),
  ]);
  const rows = prods.map((p) => ({
    id: p.id, name: p.nameEn, slug: p.slug, sku: p.sku, categoryId: p.categoryId, price: p.price, oldPrice: p.oldPrice, status: p.status, featured: p.featured,
    deletedAt: p.deletedAt?.toISOString() || null, createdAt: p.createdAt.toISOString(),
    thumb: imgs.find((i) => i.productId === p.id && i.type === "front")?.url || imgs.find((i) => i.productId === p.id)?.url || "",
    stock: vars.filter((v) => v.productId === p.id).reduce((a, b) => a + b.stock, 0),
  }));
  return <ProductsTable rows={rows} categories={cats.map((c) => ({ id: c.id, name: c.nameEn }))} undoLabel={undo[0]?.label || null} />;
}
