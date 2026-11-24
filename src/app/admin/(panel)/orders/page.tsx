import { db } from "@/db";
import * as s from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { OrdersTable } from "@/components/admin/Managers";
export default async function Orders() {
  const rows = await db.select({ id: s.orders.id, orderNumber: s.orders.orderNumber, name: s.orders.name, phone: s.orders.phone, total: s.orders.total, status: s.orders.status, createdAt: s.orders.createdAt, paymentMethod: s.orders.paymentMethod, items: sql<number>`(select coalesce(sum(qty),0)::int from order_items where order_id = ${s.orders.id})` }).from(s.orders).orderBy(desc(s.orders.createdAt));
  return <OrdersTable rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />;
}
