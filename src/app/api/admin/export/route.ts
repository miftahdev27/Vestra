import { db } from "@/db";
import * as s from "@/db/schema";
import { asc, desc, isNull } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
/** GET /api/admin/export?type=orders|subscribers|products (&status,&from,&to for orders) */
export async function GET(req: Request) {
  try { await requireAdmin(); } catch { return new Response("Unauthorized", { status: 401 }); }
  const u = new URL(req.url); const type = u.searchParams.get("type");
  let csv = "";
  if (type === "orders") {
    const st = u.searchParams.get("status"), from = u.searchParams.get("from"), to = u.searchParams.get("to");
    const [orders, items] = await Promise.all([db.select().from(s.orders).orderBy(desc(s.orders.createdAt)), db.select().from(s.orderItems)]);
    const list = orders.filter((o) => (!st || o.status === st) && (!from || o.createdAt.toISOString() >= from) && (!to || o.createdAt.toISOString().slice(0, 10) <= to));
    csv = toCsv([["order_number", "date", "status", "name", "phone", "email", "division", "district", "area", "address", "payment", "delivery_method", "items", "subtotal", "discount", "coupon", "delivery", "total", "notes"],
      ...list.map((o) => [o.orderNumber, o.createdAt.toISOString(), o.status, o.name, o.phone, o.email, o.division, o.district, o.area, o.address, o.paymentMethod, o.deliveryMethod, items.filter((i) => i.orderId === o.id).map((i) => `${i.name} (${i.size}) x${i.qty}`).join("; "), o.subtotal, o.discount, o.couponCode, o.deliveryCharge, o.total, o.notes])]);
  } else if (type === "subscribers") {
    const rows = await db.select().from(s.subscribers).orderBy(desc(s.subscribers.createdAt));
    csv = toCsv([["email", "subscribed_at"], ...rows.map((r) => [r.email, r.createdAt.toISOString()])]);
  } else if (type === "products") {
    const [prods, cats, vars] = await Promise.all([db.select().from(s.products).where(isNull(s.products.deletedAt)).orderBy(asc(s.products.id)), db.select().from(s.categories), db.select().from(s.productVariants)]);
    csv = toCsv([["slug", "name_en", "name_bn", "category", "price", "old_price", "sku", "status", "featured", "stock (size:qty|…)", "short_en", "short_bn"],
      ...prods.map((p) => [p.slug, p.nameEn, p.nameBn, cats.find((c) => c.id === p.categoryId)?.slug || "", p.price, p.oldPrice ?? "", p.sku, p.status, p.featured ? 1 : 0, vars.filter((v) => v.productId === p.id).map((v) => `${v.size}:${v.stock}`).join("|"), p.shortEn, p.shortBn])]);
  } else return new Response("Unknown type", { status: 400 });
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vestra-${type}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
