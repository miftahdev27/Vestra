import { db } from "@/db";
import * as s from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { logActivity } from "@/lib/activity";
import { slugify } from "@/lib/format";
/** POST CSV (same columns as export). Upserts products by slug; updates stock if provided. */
export async function POST(req: Request) {
  try { await requireAdmin(); } catch { return Response.json({ error: "Unauthorized" }, { status: 401 }); }
  const f = (await req.formData()).get("file");
  if (!(f instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  const rows = parseCsv(await f.text());
  const head = rows.shift()?.map((h) => h.trim().split(" ")[0]) || [];
  const idx = (k: string) => head.indexOf(k);
  if (idx("name_en") < 0 || idx("price") < 0) return Response.json({ error: "CSV needs at least name_en and price columns" }, { status: 400 });
  const cats = await db.select().from(s.categories);
  let created = 0, updated = 0;
  for (const r of rows) {
    const get = (k: string) => (idx(k) >= 0 ? (r[idx(k)] || "").trim() : "");
    const slug = slugify(get("slug") || get("name_en")); if (!slug) continue;
    const price = Math.round(Number(get("price"))); if (!Number.isFinite(price)) continue;
    const v = { nameEn: get("name_en"), nameBn: get("name_bn"), price, oldPrice: get("old_price") ? Math.round(Number(get("old_price"))) : null, sku: get("sku"), status: get("status") || "draft", featured: get("featured") === "1", categoryId: cats.find((c) => c.slug === get("category"))?.id ?? null, shortEn: get("short_en"), shortBn: get("short_bn"), updatedAt: new Date() };
    const [ex] = await db.select().from(s.products).where(eq(s.products.slug, slug));
    let id: number;
    if (ex) { await db.update(s.products).set(v).where(eq(s.products.id, ex.id)); id = ex.id; updated++; } else { [{ id }] = await db.insert(s.products).values({ ...v, slug }).returning({ id: s.products.id }); created++; }
    const stock = get("stock");
    if (stock) { await db.delete(s.productVariants).where(eq(s.productVariants.productId, id)); const vs = stock.split("|").map((x) => x.split(":")).filter((x) => x[0]); if (vs.length) await db.insert(s.productVariants).values(vs.map(([size, n]) => ({ productId: id, size: size.trim(), stock: Math.max(0, Number(n) || 0) }))); }
  }
  await logActivity("import", "product", "", `${created} created, ${updated} updated`);
  return Response.json({ created, updated });
}
