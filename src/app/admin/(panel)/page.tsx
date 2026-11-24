import Link from "next/link";
import { db } from "@/db";
import * as s from "@/db/schema";
import { desc, isNull, sql } from "drizzle-orm";
import { Plus, Home, Palette } from "lucide-react";
import { adminT, adminLang } from "@/lib/admin-server";
import { getSettings } from "@/lib/content";
import { RevenueChart } from "@/components/admin/Charts";
import { formatPrice, formatDate } from "@/lib/format";
import { ADMIN_DICT } from "@/lib/admin-i18n";
import { REGISTRY_MAP } from "@/lib/content-registry";

export default async function Dashboard() {
  const [t, lang, { site }] = await Promise.all([adminT(), adminLang(), getSettings()]);
  const P = (n: number) => formatPrice(n, { locale: "en", symbol: site.currencySymbol, position: site.currencyPosition });
  const [orders, prodCount, low, top] = await Promise.all([
    db.select().from(s.orders).orderBy(desc(s.orders.createdAt)),
    db.select({ n: sql<number>`count(*)::int` }).from(s.products).where(isNull(s.products.deletedAt)),
    db.execute(sql`select p.id, p.name_en as name, v.size, v.stock from product_variants v join products p on p.id = v.product_id where p.deleted_at is null and v.stock <= ${site.lowStock} order by v.stock asc limit 8`),
    db.execute(sql`select oi.name, sum(oi.qty)::int as qty, sum(oi.qty * oi.price)::int as revenue from order_items oi join orders o on o.id = oi.order_id where o.status <> 'cancelled' group by oi.name order by qty desc limit 5`),
  ]);
  const now = new Date().getTime(), day = 86400000;
  const live = orders.filter((o) => o.status !== "cancelled");
  const sumSince = (ms: number) => live.filter((o) => now - o.createdAt.getTime() < ms).reduce((a, b) => a + b.total, 0);
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  const revenueDelivered = orders.filter((o) => o.status === "delivered").reduce((a, b) => a + b.total, 0);
  const chart = Array.from({ length: 30 }, (_, i) => { const d = new Date(now - (29 - i) * day); const k = d.toDateString(); return { day: `${d.getDate()}/${d.getMonth() + 1}`, revenue: live.filter((o) => o.createdAt.toDateString() === k).reduce((a, b) => a + b.total, 0) }; });
  const byStatus = ["pending", "confirmed", "shipped", "delivered", "cancelled"].map((st) => ({ st, n: orders.filter((o) => o.status === st).length }));
  const statusLabel = (st: string) => (lang === "bn" ? REGISTRY_MAP[`status.${st}`]?.bn : REGISTRY_MAP[`status.${st}`]?.en) || st;
  const cards = [
    [t("totalProducts"), String(prodCount[0].n)], [t("totalOrders"), String(orders.length)], [t("pending"), String(byStatus[0].n)],
    [`${t("revenue")} (${statusLabel("delivered")})`, P(revenueDelivered)], [t("lowStock"), String(low.rows.length)],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight">{t("dashboard")}</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/admin/products/new" className="inline-flex h-9 items-center gap-2 rounded-[3px] bg-accent px-3 font-medium text-accent-ink"><Plus size={14} />{t("addProduct")}</Link>
          <Link href="/admin/content?tab=home" className="inline-flex h-9 items-center gap-2 rounded-[3px] border border-line px-3"><Home size={14} />{t("editHome")}</Link>
          <Link href="/admin/theme" className="inline-flex h-9 items-center gap-2 rounded-[3px] border border-line px-3"><Palette size={14} />{t("changeTheme")}</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{cards.map(([l, v]) => <div key={l} className="rounded-[4px] border border-line bg-surface p-4"><p className="text-xs text-muted">{l}</p><p className="mt-2 font-mono text-2xl font-semibold">{v}</p></div>)}</div>
      <div className="grid grid-cols-3 gap-3">{[[t("today"), now - startToday.getTime()], [t("week"), 7 * day], [t("month"), 30 * day]].map(([l, ms]) => <div key={l as string} className="rounded-[4px] border border-line bg-surface p-4"><p className="text-xs text-muted">{t("revenue")} · {l}</p><p className="mt-1 font-mono text-lg font-semibold">{P(sumSince(ms as number))}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-[4px] border border-line bg-surface p-5 lg:col-span-2"><h2 className="mb-4 text-sm font-semibold">{t("revenue30")}</h2><RevenueChart data={chart} symbol={site.currencySymbol} /></section>
        <section className="rounded-[4px] border border-line bg-surface p-5"><h2 className="mb-4 text-sm font-semibold">{t("byStatus")}</h2>
          <ul className="space-y-3">{byStatus.map(({ st, n }) => <li key={st}><div className="flex justify-between text-sm"><span>{statusLabel(st)}</span><span className="font-mono">{n}</span></div><div className="mt-1 h-1.5 bg-line"><div className="h-full bg-ink" style={{ width: `${orders.length ? (n / orders.length) * 100 : 0}%` }} /></div></li>)}</ul></section>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-[4px] border border-line bg-surface lg:col-span-2"><h2 className="border-b border-line px-5 py-3 text-sm font-semibold">{t("recentOrders")}</h2>
          <div className="overflow-x-auto"><table className="w-full text-sm"><tbody>{orders.slice(0, 7).map((o) => <tr key={o.id} className="border-b border-line last:border-0 hover:bg-bg"><td className="px-5 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs underline">{o.orderNumber}</Link></td><td>{o.name}</td><td className="text-muted">{formatDate(o.createdAt, "en")}</td><td><span className="text-xs">{statusLabel(o.status)}</span></td><td className="px-5 text-right font-mono">{P(o.total)}</td></tr>)}</tbody></table></div></section>
        <div className="space-y-6">
          <section className="rounded-[4px] border border-line bg-surface p-5"><h2 className="mb-3 text-sm font-semibold">{t("topSelling")}</h2><ol className="space-y-2 text-sm">{(top.rows as { name: string; qty: number; revenue: number }[]).map((r, i) => <li key={r.name} className="flex justify-between gap-2"><span className="truncate"><span className="mr-2 font-mono text-muted">{i + 1}</span>{r.name}</span><span className="font-mono text-xs">{r.qty}×</span></li>)}</ol></section>
          <section className="rounded-[4px] border border-line bg-surface p-5"><h2 className="mb-3 text-sm font-semibold">{t("lowStock")} (≤{site.lowStock})</h2><ul className="space-y-2 text-sm">{(low.rows as { id: number; name: string; size: string; stock: number }[]).map((r, i) => <li key={i} className="flex justify-between gap-2"><Link href={`/admin/products/${r.id}`} className="truncate hover:underline">{r.name} <span className="text-muted">· {r.size}</span></Link><span className={`font-mono text-xs ${r.stock === 0 ? "text-sale" : ""}`}>{r.stock}</span></li>)}</ul></section>
        </div>
      </div>
      <p className="text-[11px] text-muted">{ADMIN_DICT[lang].autosave ? "" : ""}</p>
    </div>
  );
}
