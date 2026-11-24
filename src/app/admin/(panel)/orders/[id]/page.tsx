import { notFound } from "next/navigation";
import { db } from "@/db";
import * as s from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSettings } from "@/lib/content";
import { OrderDetail } from "@/components/admin/Managers";
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, Number(id)));
  if (!o) notFound();
  const [lines, { site }] = await Promise.all([db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id)), getSettings()]);
  return <OrderDetail o={{ ...o, createdAt: o.createdAt.toISOString(), items: lines.length, lines }} siteName={site.siteNameEn} contact={`${site.addressEn} · ${site.phone} · ${site.email}`} />;
}
