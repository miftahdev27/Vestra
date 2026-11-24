"use server";
/** Public storefront server actions: newsletter, contact, coupon, checkout. */
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { eq, sql, and, isNull, inArray } from "drizzle-orm";
import { getSettings } from "@/lib/content";

export async function subscribe(email: string) {
  const ok = z.string().email().safeParse(email.trim().toLowerCase());
  if (!ok.success) return { ok: false };
  await db.insert(s.subscribers).values({ email: ok.data }).onConflictDoNothing();
  return { ok: true };
}

const msgSchema = z.object({ name: z.string().min(2).max(100), email: z.string().email(), phone: z.string().max(30).optional().default(""), subject: z.string().max(150).optional().default(""), body: z.string().min(5).max(5000) });
export async function sendMessage(data: z.input<typeof msgSchema>) {
  const p = msgSchema.safeParse(data);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message };
  await db.insert(s.messages).values(p.data);
  return { ok: true };
}

async function findCoupon(code: string, subtotal: number) {
  const [c] = await db.select().from(s.coupons).where(eq(s.coupons.code, code.trim().toUpperCase()));
  if (!c || !c.active) return null;
  if (c.expiresAt && c.expiresAt < new Date()) return null;
  if (c.usageLimit != null && c.used >= c.usageLimit) return null;
  if (subtotal < c.minOrder) return null;
  return c;
}
export async function applyCoupon(code: string, subtotal: number) {
  const c = await findCoupon(code, subtotal);
  return c ? { ok: true as const, coupon: { code: c.code, type: c.type, value: c.value, minOrder: c.minOrder } } : { ok: false as const };
}

const orderSchema = z.object({
  name: z.string().min(2).max(100), phone: z.string().regex(/^(\+?88)?01[3-9]\d{8}$/), email: z.string().email().or(z.literal("")).default(""),
  division: z.string().min(2), district: z.string().min(2), area: z.string().min(2), address: z.string().min(4).max(300),
  deliveryMethod: z.enum(["inside", "outside"]), paymentMethod: z.string().min(1).max(40), notes: z.string().max(1000).default(""),
  coupon: z.string().optional().default(""), locale: z.string().default("en"),
  items: z.array(z.object({ productId: z.number(), size: z.string(), color: z.string(), qty: z.number().int().min(1).max(20) })).min(1),
});
export type OrderInput = z.input<typeof orderSchema>;

/** Validates, recomputes prices server-side, checks + reduces stock atomically, saves order with snapshots. */
export async function placeOrder(input: OrderInput): Promise<{ ok: true; orderNumber: string; phoneLast4: string } | { ok: false; error: string }> {
  const p = orderSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Please check the highlighted fields." };
  const d = p.data;
  const { site } = await getSettings();
  if (!site.payments.some((p) => p.id === d.paymentMethod && p.enabled)) return { ok: false, error: "Choose a valid payment method." };
  try {
    const orderNumber = await db.transaction(async (tx) => {
      let subtotal = 0;
      const snaps: (typeof s.orderItems.$inferInsert)[] = [];
      for (const it of d.items) {
        const [prod] = await tx.select().from(s.products).where(and(eq(s.products.id, it.productId), eq(s.products.status, "active"), isNull(s.products.deletedAt)));
        if (!prod) throw new Error("A product in your bag is no longer available.");
        const upd = await tx.update(s.productVariants).set({ stock: sql`${s.productVariants.stock} - ${it.qty}` })
          .where(and(eq(s.productVariants.productId, it.productId), eq(s.productVariants.size, it.size), sql`${s.productVariants.stock} >= ${it.qty}`)).returning();
        if (!upd.length) throw new Error(`${prod.nameEn} (${it.size}) doesn't have enough stock.`);
        const [img] = await tx.select().from(s.productImages).where(and(eq(s.productImages.productId, prod.id), eq(s.productImages.type, "front")));
        subtotal += prod.price * it.qty;
        snaps.push({ orderId: 0, productId: prod.id, name: prod.nameEn, image: img?.url || "", size: it.size, color: it.color, price: prod.price, qty: it.qty });
      }
      let discount = 0, couponCode = "";
      if (d.coupon) {
        const c = await findCoupon(d.coupon, subtotal);
        if (c) {
          discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
          couponCode = c.code;
          await tx.update(s.coupons).set({ used: sql`${s.coupons.used} + 1` }).where(eq(s.coupons.id, c.id));
        }
      }
      const deliveryCharge = subtotal - discount >= site.freeThreshold ? 0 : d.deliveryMethod === "inside" ? site.deliveryInside : site.deliveryOutside;
      const num = `${site.orderPrefix}-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
      const [o] = await tx.insert(s.orders).values({
        orderNumber: num, name: d.name, phone: d.phone, email: d.email, division: d.division, district: d.district, area: d.area, address: d.address,
        deliveryMethod: d.deliveryMethod, deliveryCharge, paymentMethod: d.paymentMethod, notes: d.notes, subtotal, discount, total: subtotal - discount + deliveryCharge, couponCode, locale: d.locale,
      }).returning();
      await tx.insert(s.orderItems).values(snaps.map((x) => ({ ...x, orderId: o.id })));
      return num;
    });
    return { ok: true, orderNumber, phoneLast4: d.phone.replace(/\D/g, "").slice(-4) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not place order." };
  }
}

/** Re-checks bag lines against the catalogue so the cart never shows an old price, a higher qty than stock, or a removed product. */
export async function revalidateCart(items: { productId: number; size: string; color: string; qty: number }[]) {
  if (!items.length) return { items: [] as { key: string; price: number; max: number; available: boolean }[] };
  const ids = [...new Set(items.map((i) => i.productId))];
  const [prods, vars] = await Promise.all([
    db.select({ id: s.products.id, price: s.products.price, status: s.products.status, deletedAt: s.products.deletedAt }).from(s.products).where(inArray(s.products.id, ids)),
    db.select({ productId: s.productVariants.productId, size: s.productVariants.size, stock: s.productVariants.stock }).from(s.productVariants).where(inArray(s.productVariants.productId, ids)),
  ]);
  return {
    items: items.map((i) => {
      const p = prods.find((x) => x.id === i.productId);
      const stock = vars.find((v) => v.productId === i.productId && v.size === i.size)?.stock ?? 0;
      const available = !!p && p.status === "active" && !p.deletedAt;
      return { key: `${i.productId}-${i.size}-${i.color}`, price: p?.price ?? 0, max: Math.max(1, stock), available };
    }),
  };
}
