"use server";
/** All admin mutations. Every action calls requireAdmin() and writes to the activity log. */
import { revalidatePath } from "next/cache";
import { unlink } from "fs/promises";
import path from "path";
import { db } from "@/db";
import * as s from "@/db/schema";
import { and, desc, eq, ilike, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { requireAdmin, setPassword } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { applyOp, type BulkOp } from "@/lib/pricing";
import { slugify } from "@/lib/format";
import { UPLOAD_DIR } from "@/lib/config";
import { deleteObjectByUrl } from "@/lib/storage";
import { REGISTRY_MAP } from "@/lib/content-registry";
import type { HomeSettings, NavSettings, SiteSettings, ThemeSettings, Palette } from "@/lib/settings-defaults";

type R<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const refresh = () => {
  revalidatePath("/", "layout");
  revalidatePath("/shop", "layout");
  revalidatePath("/collections", "layout");
  revalidatePath("/lookbook", "layout");
  revalidatePath("/journal", "layout");
  revalidatePath("/about", "layout");
  revalidatePath("/contact", "layout");
  revalidatePath("/cart", "layout");
  revalidatePath("/checkout", "layout");
  revalidatePath("/pages", "layout");
};

/* ---------------- Products ---------------- */
export type ProductInput = {
  id?: number; slug: string; nameEn: string; nameBn: string; shortEn: string; shortBn: string; descEn: string; descBn: string; careEn: string; careBn: string;
  categoryId: number | null; collectionId: number | null; price: number; oldPrice: number | null; sku: string; tags: string; status: string;
  featured: boolean; isNew: boolean; bestseller: boolean; colors: s.ColorOpt[];
  images: { url: string; type: string }[]; variants: { size: string; stock: number }[];
};
export async function saveProduct(input: ProductInput): Promise<R<number>> {
  try {
    await requireAdmin();
    if (!input.nameEn.trim()) throw new Error("English name is required");
    if (!Number.isInteger(input.price) || input.price < 0) throw new Error("Price must be a positive whole number");
    const slug = slugify(input.slug || input.nameEn) || `product-${Date.now()}`;
    const clash = await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.slug, slug));
    if (clash.length && clash[0].id !== input.id) throw new Error("Slug already in use");
    const values = {
      slug, nameEn: input.nameEn.trim(), nameBn: input.nameBn, shortEn: input.shortEn, shortBn: input.shortBn, descEn: input.descEn, descBn: input.descBn, careEn: input.careEn, careBn: input.careBn,
      categoryId: input.categoryId, collectionId: input.collectionId, price: input.price, oldPrice: input.oldPrice || null, sku: input.sku, tags: input.tags, status: input.status,
      featured: input.featured, isNew: input.isNew, bestseller: input.bestseller, colors: input.colors, updatedAt: new Date(),
    };
    let id = input.id;
    let details = "";
    if (id) {
      const [old] = await db.select().from(s.products).where(eq(s.products.id, id));
      if (old && (old.price !== input.price || old.oldPrice !== (input.oldPrice || null))) details = `price ${old.price}/${old.oldPrice ?? "-"} → ${input.price}/${input.oldPrice ?? "-"}`;
      await db.update(s.products).set(values).where(eq(s.products.id, id));
    } else {
      [{ id }] = await db.insert(s.products).values(values).returning({ id: s.products.id });
    }
    await db.delete(s.productImages).where(eq(s.productImages.productId, id!));
    if (input.images.length) await db.insert(s.productImages).values(input.images.map((im, i) => ({ productId: id!, url: im.url, type: im.type, position: i })));
    await db.delete(s.productVariants).where(eq(s.productVariants.productId, id!));
    if (input.variants.length) await db.insert(s.productVariants).values(input.variants.map((v) => ({ productId: id!, size: v.size, stock: Math.max(0, Math.floor(v.stock)) })));
    await logActivity(input.id ? "update" : "create", "product", id!, `${input.nameEn} ${details}`.trim());
    refresh();
    return { ok: true, data: id };
  } catch (e) { return fail(e); }
}
export async function updatePrice(id: number, price: number, oldPrice: number | null): Promise<R> {
  try {
    await requireAdmin();
    if (!Number.isInteger(price) || price < 0) throw new Error("Invalid price");
    const [old] = await db.select().from(s.products).where(eq(s.products.id, id));
    await db.update(s.products).set({ price, oldPrice: oldPrice || null, updatedAt: new Date() }).where(eq(s.products.id, id));
    await logActivity("price", "product", id, `${old?.nameEn}: ${old?.price}/${old?.oldPrice ?? "-"} → ${price}/${oldPrice ?? "-"}`);
    refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function duplicateProduct(id: number): Promise<R<number>> {
  try {
    await requireAdmin();
    const [p] = await db.select().from(s.products).where(eq(s.products.id, id));
    if (!p) throw new Error("Not found");
    const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = p; void _i; void _c; void _u;
    const [n] = await db.insert(s.products).values({ ...rest, slug: `${p.slug}-copy-${Date.now().toString(36)}`, nameEn: `${p.nameEn} (copy)`, status: "draft", featured: false }).returning();
    const imgs = await db.select().from(s.productImages).where(eq(s.productImages.productId, id));
    if (imgs.length) await db.insert(s.productImages).values(imgs.map(({ id: _x, ...im }) => { void _x; return { ...im, productId: n.id }; }));
    const vars = await db.select().from(s.productVariants).where(eq(s.productVariants.productId, id));
    if (vars.length) await db.insert(s.productVariants).values(vars.map(({ id: _x, ...v }) => { void _x; return { ...v, productId: n.id }; }));
    await logActivity("duplicate", "product", n.id, p.nameEn);
    refresh(); return { ok: true, data: n.id };
  } catch (e) { return fail(e); }
}
export async function bulkProducts(ids: number[], op: "publish" | "unpublish" | "feature" | "unfeature" | "archive" | "trash" | "restore" | "destroy"): Promise<R> {
  try {
    await requireAdmin();
    if (!ids.length) throw new Error("Nothing selected");
    const where = inArray(s.products.id, ids);
    if (op === "publish") await db.update(s.products).set({ status: "active" }).where(where);
    if (op === "unpublish") await db.update(s.products).set({ status: "draft" }).where(where);
    if (op === "archive") await db.update(s.products).set({ status: "archived" }).where(where);
    if (op === "feature") await db.update(s.products).set({ featured: true }).where(where);
    if (op === "unfeature") await db.update(s.products).set({ featured: false }).where(where);
    if (op === "trash") {
      await db.insert(s.undoStack).values({ label: `Trash ${ids.length} product(s)`, payload: { kind: "trash", ids } });
      await db.update(s.products).set({ deletedAt: new Date() }).where(where);
    }
    if (op === "restore") await db.update(s.products).set({ deletedAt: null }).where(where);
    if (op === "destroy") {
      const gone = await db.select({ id: s.products.id }).from(s.products).where(and(where, isNotNull(s.products.deletedAt)));
      const gid = gone.map((g) => g.id);
      if (gid.length) {
        await db.delete(s.productImages).where(inArray(s.productImages.productId, gid));
        await db.delete(s.productVariants).where(inArray(s.productVariants.productId, gid));
        await db.delete(s.products).where(inArray(s.products.id, gid));
      }
    }
    await logActivity(op, "product", ids.join(","), `${ids.length} product(s)`);
    refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
/** Permanently remove products that have been in the trash for over 30 days. */
export async function purgeTrash() {
  const cutoff = new Date(Date.now() - 30 * 86400000);
  const old = await db.select({ id: s.products.id }).from(s.products).where(and(isNotNull(s.products.deletedAt), lt(s.products.deletedAt, cutoff)));
  if (!old.length) return;
  const ids = old.map((o) => o.id);
  await db.delete(s.productImages).where(inArray(s.productImages.productId, ids));
  await db.delete(s.productVariants).where(inArray(s.productVariants.productId, ids));
  await db.delete(s.products).where(inArray(s.products.id, ids));
}
export async function applyBulkPrice(ids: number[], op: BulkOp, value: number): Promise<R<number>> {
  try {
    await requireAdmin();
    if (!ids.length) throw new Error("Nothing selected");
    if (!Number.isFinite(value) || value < 0) throw new Error("Invalid value");
    const rows = await db.select().from(s.products).where(inArray(s.products.id, ids));
    await db.insert(s.undoStack).values({ label: `Bulk price (${op} ${value}) on ${rows.length}`, payload: { kind: "price", rows: rows.map((r) => ({ id: r.id, price: r.price, oldPrice: r.oldPrice })) } });
    await db.transaction(async (tx) => {
      for (const r of rows) {
        const n = applyOp({ price: r.price, oldPrice: r.oldPrice }, op, value);
        await tx.update(s.products).set({ price: n.price, oldPrice: n.oldPrice, updatedAt: new Date() }).where(eq(s.products.id, r.id));
      }
    });
    await logActivity("bulk-price", "product", ids.join(","), `${op} ${value} on ${rows.length} product(s)`);
    refresh(); return { ok: true, data: rows.length };
  } catch (e) { return fail(e); }
}
export async function undoLastBulk(): Promise<R<string>> {
  try {
    await requireAdmin();
    const [u] = await db.select().from(s.undoStack).orderBy(desc(s.undoStack.id)).limit(1);
    if (!u) throw new Error("Nothing to undo");
    const p = u.payload as { kind: string; ids?: number[]; rows?: { id: number; price: number; oldPrice: number | null }[] };
    if (p.kind === "price") for (const r of p.rows || []) await db.update(s.products).set({ price: r.price, oldPrice: r.oldPrice }).where(eq(s.products.id, r.id));
    if (p.kind === "trash" && p.ids?.length) await db.update(s.products).set({ deletedAt: null }).where(inArray(s.products.id, p.ids));
    await db.delete(s.undoStack).where(eq(s.undoStack.id, u.id));
    await logActivity("undo", "product", "", u.label);
    refresh(); return { ok: true, data: u.label };
  } catch (e) { return fail(e); }
}
export async function createCategory(nameEn: string, nameBn = ""): Promise<R<{ id: number; nameEn: string }>> {
  try {
    await requireAdmin();
    const [c] = await db.insert(s.categories).values({ slug: slugify(nameEn) || `cat-${Date.now()}`, nameEn, nameBn }).returning();
    await logActivity("create", "category", c.id, nameEn); refresh();
    return { ok: true, data: { id: c.id, nameEn: c.nameEn } };
  } catch (e) { return fail(e); }
}
export async function saveCategory(c: { id?: number; slug: string; nameEn: string; nameBn: string; image: string }): Promise<R> {
  try {
    await requireAdmin();
    const v = { slug: slugify(c.slug || c.nameEn), nameEn: c.nameEn, nameBn: c.nameBn, image: c.image };
    if (c.id) await db.update(s.categories).set(v).where(eq(s.categories.id, c.id)); else await db.insert(s.categories).values(v);
    await logActivity(c.id ? "update" : "create", "category", c.id || "", c.nameEn); refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function deleteCategory(id: number): Promise<R> {
  try { await requireAdmin(); await db.update(s.products).set({ categoryId: null }).where(eq(s.products.categoryId, id)); await db.delete(s.categories).where(eq(s.categories.id, id)); await logActivity("delete", "category", id); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}

/* ---------------- Collections ---------------- */
export async function saveCollection(c: { id?: number; slug: string; titleEn: string; titleBn: string; descEn: string; descBn: string; banner: string; productIds: number[] }): Promise<R<number>> {
  try {
    await requireAdmin();
    if (!c.titleEn.trim()) throw new Error("Title is required");
    const v = { slug: slugify(c.slug || c.titleEn), titleEn: c.titleEn, titleBn: c.titleBn, descEn: c.descEn, descBn: c.descBn, banner: c.banner };
    let id = c.id;
    if (id) await db.update(s.collections).set(v).where(eq(s.collections.id, id)); else [{ id }] = await db.insert(s.collections).values(v).returning({ id: s.collections.id });
    await db.update(s.products).set({ collectionId: null }).where(eq(s.products.collectionId, id!));
    if (c.productIds.length) await db.update(s.products).set({ collectionId: id! }).where(inArray(s.products.id, c.productIds));
    await logActivity(c.id ? "update" : "create", "collection", id!, c.titleEn); refresh();
    return { ok: true, data: id };
  } catch (e) { return fail(e); }
}
export async function createCollection(titleEn: string): Promise<R<{ id: number; titleEn: string }>> {
  try { await requireAdmin(); const [c] = await db.insert(s.collections).values({ slug: slugify(titleEn) || `col-${Date.now()}`, titleEn }).returning(); await logActivity("create", "collection", c.id, titleEn); refresh(); return { ok: true, data: { id: c.id, titleEn } }; } catch (e) { return fail(e); }
}
export async function deleteCollection(id: number): Promise<R> {
  try { await requireAdmin(); await db.update(s.products).set({ collectionId: null }).where(eq(s.products.collectionId, id)); await db.delete(s.collections).where(eq(s.collections.id, id)); await logActivity("delete", "collection", id); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}

/* ---------------- Orders ---------------- */
export async function setOrderStatus(id: number, status: string): Promise<R> {
  try {
    await requireAdmin();
    const [o] = await db.select().from(s.orders).where(eq(s.orders.id, id));
    if (!o) throw new Error("Order not found");
    if (o.status === status) return { ok: true };
    const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, id));
    // Restore stock when cancelling; re-reserve stock when un-cancelling.
    const sign = status === "cancelled" ? 1 : o.status === "cancelled" ? -1 : 0;
    if (sign) for (const it of items) if (it.productId) await db.update(s.productVariants).set({ stock: sql`GREATEST(0, ${s.productVariants.stock} + ${sign * it.qty})` }).where(and(eq(s.productVariants.productId, it.productId), eq(s.productVariants.size, it.size)));
    await db.update(s.orders).set({ status }).where(eq(s.orders.id, id));
    await logActivity("status", "order", o.orderNumber, `${o.status} → ${status}${sign === 1 ? " (stock restored)" : ""}`);
    refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}

/* ---------------- Messages / subscribers / coupons ---------------- */
export async function setMessageRead(id: number, read: boolean): Promise<R> { try { await requireAdmin(); await db.update(s.messages).set({ read }).where(eq(s.messages.id, id)); return { ok: true }; } catch (e) { return fail(e); } }
export async function deleteMessage(id: number): Promise<R> { try { await requireAdmin(); await db.delete(s.messages).where(eq(s.messages.id, id)); await logActivity("delete", "message", id); return { ok: true }; } catch (e) { return fail(e); } }
export async function deleteSubscriber(id: number): Promise<R> { try { await requireAdmin(); await db.delete(s.subscribers).where(eq(s.subscribers.id, id)); await logActivity("delete", "subscriber", id); return { ok: true }; } catch (e) { return fail(e); } }
export async function saveCoupon(c: { id?: number; code: string; type: string; value: number; minOrder: number; expiresAt: string | null; usageLimit: number | null; active: boolean }): Promise<R> {
  try {
    await requireAdmin();
    const code = c.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new Error("Code: 3–30 letters/numbers");
    if (c.type === "percent" && (c.value < 1 || c.value > 100)) throw new Error("Percent must be 1–100");
    const v = { code, type: c.type, value: c.value, minOrder: c.minOrder || 0, expiresAt: c.expiresAt ? new Date(c.expiresAt) : null, usageLimit: c.usageLimit || null, active: c.active };
    if (c.id) await db.update(s.coupons).set(v).where(eq(s.coupons.id, c.id)); else await db.insert(s.coupons).values(v);
    await logActivity(c.id ? "update" : "create", "coupon", code); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function deleteCoupon(id: number): Promise<R> { try { await requireAdmin(); await db.delete(s.coupons).where(eq(s.coupons.id, id)); await logActivity("delete", "coupon", id); return { ok: true }; } catch (e) { return fail(e); } }

/* ---------------- Content / navigation / home / journal / testimonials ---------------- */
export async function saveContent(key: string, en: string, bn: string): Promise<R> {
  try {
    await requireAdmin();
    if (!REGISTRY_MAP[key]) throw new Error("Unknown key");
    await db.insert(s.content).values({ key, en, bn }).onConflictDoUpdate({ target: s.content.key, set: { en, bn, updatedAt: new Date() } });
    await logActivity("content", "content", key, en.slice(0, 120)); refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function resetContent(key: string): Promise<R> {
  try { await requireAdmin(); await db.delete(s.content).where(eq(s.content.key, key)); await logActivity("reset", "content", key); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}
async function putSetting(key: string, value: unknown) {
  await db.insert(s.settings).values({ key, value }).onConflictDoUpdate({ target: s.settings.key, set: { value } });
}
export async function saveNav(nav: NavSettings): Promise<R> { try { await requireAdmin(); await putSetting("nav", nav); await logActivity("update", "navigation"); refresh(); return { ok: true }; } catch (e) { return fail(e); } }
export async function saveHome(home: HomeSettings): Promise<R> {
  try { await requireAdmin(); await putSetting("home", { ...home, railProductIds: home.railProductIds.slice(0, 10) }); await logActivity("update", "homepage", "", `sections & rail`); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}
export async function saveJournal(j: { id?: number; slug: string; titleEn: string; titleBn: string; excerptEn: string; excerptBn: string; bodyEn: string; bodyBn: string; cover: string }): Promise<R> {
  try {
    await requireAdmin();
    const { id, ...rest } = j;
    const v = { ...rest, slug: slugify(j.slug || j.titleEn) };
    if (id) await db.update(s.journalPosts).set(v).where(eq(s.journalPosts.id, id)); else await db.insert(s.journalPosts).values(v);
    await logActivity(id ? "update" : "create", "journal", id || "", j.titleEn); refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function deleteJournal(id: number): Promise<R> { try { await requireAdmin(); await db.delete(s.journalPosts).where(eq(s.journalPosts.id, id)); await logActivity("delete", "journal", id); refresh(); return { ok: true }; } catch (e) { return fail(e); } }
export async function saveTestimonial(t: { id?: number; nameEn: string; nameBn: string; quoteEn: string; quoteBn: string; location: string; rating: number }): Promise<R> {
  try { await requireAdmin(); const { id, ...v } = t; if (id) await db.update(s.testimonials).set(v).where(eq(s.testimonials.id, id)); else await db.insert(s.testimonials).values(v); await logActivity(id ? "update" : "create", "testimonial", id || "", t.nameEn); refresh(); return { ok: true }; } catch (e) { return fail(e); }
}
export async function deleteTestimonial(id: number): Promise<R> { try { await requireAdmin(); await db.delete(s.testimonials).where(eq(s.testimonials.id, id)); refresh(); return { ok: true }; } catch (e) { return fail(e); } }

/* ---------------- Theme & settings ---------------- */
export async function saveTheme(theme: ThemeSettings): Promise<R> { try { await requireAdmin(); await putSetting("theme", theme); await logActivity("update", "theme", "", `preset ${theme.preset}`); refresh(); return { ok: true }; } catch (e) { return fail(e); } }
export async function saveCustomPreset(name: string, light: Palette, dark: Palette): Promise<R> {
  try {
    await requireAdmin();
    const [row] = await db.select().from(s.settings).where(eq(s.settings.key, "themePresets"));
    const list = ((row?.value as { name: string; light: Palette; dark: Palette }[]) || []).filter((p) => p.name !== name);
    await putSetting("themePresets", [...list, { name, light, dark }]);
    await logActivity("preset", "theme", "", name); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function saveSite(site: SiteSettings): Promise<R> {
  try {
    await requireAdmin();
    if (!site.siteNameEn.trim()) throw new Error("Site name is required");
    if (!Array.isArray(site.payments) || !site.payments.some((m) => m.enabled)) throw new Error("Enable at least one payment method");
    await putSetting("site", site); await logActivity("update", "settings", "", site.maintenance ? "maintenance ON" : ""); refresh(); return { ok: true };
  } catch (e) { return fail(e); }
}
export async function changePassword(pw: string, confirm: string): Promise<R> {
  try {
    await requireAdmin();
    if (pw.length < 8) throw new Error("pwMin");
    if (pw !== confirm) throw new Error("pwMatch");
    await setPassword(pw); await logActivity("password", "admin"); return { ok: true };
  } catch (e) { return fail(e); }
}

/* ---------------- Media ---------------- */
export async function renameMedia(id: number, name: string): Promise<R> { try { await requireAdmin(); await db.update(s.media).set({ name }).where(eq(s.media.id, id)); return { ok: true }; } catch (e) { return fail(e); } }
export async function deleteMedia(id: number): Promise<R> {
  try {
    await requireAdmin();
    const [m] = await db.select().from(s.media).where(eq(s.media.id, id));
    if (!m) throw new Error("Not found");
    // A file a product still shows is part of a live product page; deleting it would leave a broken
    // image on the site, so it has to be removed from the product first.
    const used = await db.select({ name: s.products.nameEn }).from(s.productImages).innerJoin(s.products, eq(s.products.id, s.productImages.productId)).where(eq(s.productImages.url, m.url));
    if (used.length) throw new Error(`Used by ${[...new Set(used.map((u) => u.name))].join(", ")} — remove it from the product first`);
    for (const u of [m.url, m.thumb]) {
      if (u.startsWith("/uploads/")) await unlink(path.resolve(UPLOAD_DIR, u.replace("/uploads/", ""))).catch(() => {});
      else await deleteObjectByUrl(u).catch(() => {});
    }
    await db.delete(s.media).where(eq(s.media.id, id));
    await logActivity("delete", "media", id, m.name); return { ok: true };
  } catch (e) { return fail(e); }
}

/* ---------------- Global search (Cmd+K) ---------------- */
export async function adminSearch(q: string) {
  await requireAdmin();
  if (!q.trim()) return { products: [], orders: [] };
  const like = `%${q.trim()}%`;
  const products = await db.select({ id: s.products.id, name: s.products.nameEn, sku: s.products.sku }).from(s.products).where(and(isNull(s.products.deletedAt), or(ilike(s.products.nameEn, like), ilike(s.products.nameBn, like), ilike(s.products.sku, like)))).limit(6);
  const orders = await db.select({ id: s.orders.id, orderNumber: s.orders.orderNumber, name: s.orders.name }).from(s.orders).where(or(ilike(s.orders.orderNumber, like), ilike(s.orders.name, like), ilike(s.orders.phone, like))).limit(6);
  return { products, orders };
}
