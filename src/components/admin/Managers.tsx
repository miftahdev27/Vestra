"use client";
/** Orders table/detail, collections+categories, messages, subscribers, coupons managers. */
import Link from "next/link";
import { useMemo, useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Printer, Trash2, Plus, Mail, MailOpen, Pencil, X, ArrowLeft } from "lucide-react";
import { useT, PageHeader, Card, Field, BiInput, Toggle, ImageField, inputCls, btnGhost, btnAccent, btnPrimary, Badge, STATUS_TONE, confirmDialog, Empty } from "./ui";
import { setOrderStatus, saveCollection, deleteCollection, saveCategory, deleteCategory, setMessageRead, deleteMessage, deleteSubscriber, saveCoupon, deleteCoupon } from "@/app/admin/actions";
import { REGISTRY_MAP } from "@/lib/content-registry";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
function useStatusLabel() { const { lang } = useT(); return (s: string) => (lang === "bn" ? REGISTRY_MAP[`status.${s}`]?.bn : REGISTRY_MAP[`status.${s}`]?.en) || s; }
const money = (n: number) => `৳${n.toLocaleString()}`;
const date = (d: string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

type OrderRow = { id: number; orderNumber: string; name: string; phone: string; total: number; status: string; createdAt: string; paymentMethod: string; items: number };
export function OrdersTable({ rows }: { rows: OrderRow[] }) {
  const { t } = useT(); const sl = useStatusLabel();
  const [q, setQ] = useState(""); const [st, setSt] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [page, setPage] = useState(1);
  const list = useMemo(() => rows.filter((o) => (!st || o.status === st) && (!q || `${o.orderNumber} ${o.name} ${o.phone}`.toLowerCase().includes(q.toLowerCase())) && (!from || o.createdAt >= from) && (!to || o.createdAt.slice(0, 10) <= to)), [rows, q, st, from, to]);
  useEffect(() => setPage(1), [q, st, from, to]);
  const PER = 20, pages = Math.max(1, Math.ceil(list.length / PER));
  const qs = new URLSearchParams({ type: "orders", ...(st && { status: st }), ...(from && { from }), ...(to && { to }) }).toString();
  return (
    <div>
      <PageHeader title={t("orders")}><a href={`/api/admin/export?${qs}`} className={btnGhost}><Download size={14} />{t("export")}</a></PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${t("search")}: #, ${t("name")}, ${t("phone")}`} className={`${inputCls} max-w-xs`} />
        <select value={st} onChange={(e) => setSt(e.target.value)} className={`${inputCls} !w-auto`}><option value="">{t("status")}: {t("all")}</option>{STATUSES.map((s) => <option key={s} value={s}>{sl(s)}</option>)}</select>
        <label className="flex items-center gap-1 text-xs text-muted">{t("from")}<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputCls} !w-auto`} /></label>
        <label className="flex items-center gap-1 text-xs text-muted">{t("to")}<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputCls} !w-auto`} /></label>
      </div>
      {!list.length ? <Empty text={t("empty")} /> : (
        <div className="overflow-x-auto rounded-[4px] border border-line bg-surface"><table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-left text-xs text-muted"><tr><th className="p-3">{t("order")}</th><th>{t("date")}</th><th>{t("customer")}</th><th>{t("items")}</th><th>{t("payment")}</th><th>{t("status")}</th><th className="p-3 text-right">{t("total")}</th></tr></thead>
          <tbody>{list.slice((page - 1) * PER, page * PER).map((o) => <tr key={o.id} className="border-b border-line last:border-0 hover:bg-bg/60">
            <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-semibold underline">{o.orderNumber}</Link></td><td className="text-xs text-muted">{date(o.createdAt)}</td>
            <td>{o.name}<span className="block font-mono text-[11px] text-muted">{o.phone}</span></td><td className="font-mono">{o.items}</td><td className="uppercase text-xs">{o.paymentMethod}</td>
            <td><Badge tone={STATUS_TONE[o.status]}>{sl(o.status)}</Badge></td><td className="p-3 text-right font-mono">{money(o.total)}</td></tr>)}</tbody></table></div>)}
      {pages > 1 && <div className="mt-4 flex justify-end gap-2"><button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="self-center font-mono text-xs">{page}/{pages}</span><button className={btnGhost} disabled={page >= pages} onClick={() => setPage(page + 1)}>→</button></div>}
    </div>
  );
}

type OrderFull = OrderRow & { email: string; division: string; district: string; area: string; address: string; deliveryMethod: string; deliveryCharge: number; subtotal: number; discount: number; couponCode: string; notes: string; lines: { id: number; name: string; image: string; size: string; color: string; price: number; qty: number }[] };
export function OrderDetail({ o, siteName, contact }: { o: OrderFull; siteName: string; contact: string }) {
  const { t } = useT(); const sl = useStatusLabel(); const router = useRouter();
  const [status, setStatus] = useState(o.status); const [pending, start] = useTransition();
  const change = async (s: string) => {
    if (s === "cancelled" && !(await confirmDialog({ title: `${sl("cancelled")}?`, body: "Stock for these items will be restored.", danger: true }))) return;
    const prev = status; setStatus(s);
    start(async () => { const r = await setOrderStatus(o.id, s); if (r.ok) { toast.success(`${t("status")}: ${sl(s)}`); router.refresh(); } else { setStatus(prev); toast.error(r.error); } });
  };
  return (
    <div>
      <div className="no-print"><PageHeader title={`${t("order")} ${o.orderNumber}`} sub={date(o.createdAt)}><Link href="/admin/orders" className={btnGhost}><ArrowLeft size={14} />{t("back")}</Link><button onClick={() => window.print()} className={btnGhost}><Printer size={14} />{t("invoice")}</button></PageHeader></div>
      <div className="mb-6 hidden print:block"><p className="font-display text-3xl font-extrabold">{siteName}</p><p className="text-xs">{contact}</p><p className="mt-4 text-lg font-semibold">Invoice · {o.orderNumber} · {date(o.createdAt)}</p></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card title={t("items")}>
          <ul className="divide-y divide-line">{o.lines.map((l) => <li key={l.id} className="flex items-center gap-4 py-3"><span className="h-14 w-12 shrink-0 bg-bg">{l.image && <img src={l.image} alt="" className="h-full w-full object-contain" />}</span><div className="flex-1"><p className="font-medium">{l.name}</p><p className="text-xs text-muted">{l.size} · {l.color} · {money(l.price)} × {l.qty}</p></div><p className="font-mono">{money(l.price * l.qty)}</p></li>)}</ul>
          <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">{t("subtotal")}</dt><dd className="font-mono">{money(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">{t("discount")} ({o.couponCode})</dt><dd className="font-mono">−{money(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">{t("delivery")} ({o.deliveryMethod})</dt><dd className="font-mono">{money(o.deliveryCharge)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>{t("total")}</dt><dd className="font-mono">{money(o.total)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-6">
          <Card title={t("changeStatus")}><div className="no-print grid grid-cols-1 gap-1.5">{STATUSES.map((s) => <button key={s} disabled={pending} onClick={() => change(s)} className={`flex items-center justify-between rounded-[3px] border px-3 py-2 text-sm transition ${status === s ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>{sl(s)}{status === s && <span>●</span>}</button>)}</div><p className="hidden print:block">{sl(status)}</p></Card>
          <Card title={t("customer")}><div className="space-y-1 text-sm"><p className="font-medium">{o.name}</p><p className="font-mono">{o.phone}</p>{o.email && <p>{o.email}</p>}<p className="pt-2 text-muted">{o.address}<br />{o.area}, {o.district}, {o.division}</p><p className="pt-2"><span className="text-muted">{t("payment")}:</span> <b className="uppercase">{o.paymentMethod}</b></p>{o.notes && <p className="pt-2"><span className="text-muted">{t("notes")}:</span> {o.notes}</p>}</div></Card>
        </div>
      </div>
    </div>
  );
}

type Col = { id?: number; slug: string; titleEn: string; titleBn: string; descEn: string; descBn: string; banner: string; productIds: number[] };
type Cat = { id?: number; slug: string; nameEn: string; nameBn: string; image: string };
export function CollectionsManager({ collections, categories, products }: { collections: Col[]; categories: Cat[]; products: { id: number; name: string; collectionId: number | null }[] }) {
  const { t } = useT(); const router = useRouter();
  const [edit, setEdit] = useState<Col | null>(null); const [cat, setCat] = useState<Cat | null>(null); const [busy, setBusy] = useState(false);
  const done = (r: { ok: boolean; error?: string }) => { setBusy(false); if (r.ok) { toast.success(t("saved")); setEdit(null); setCat(null); router.refresh(); } else toast.error(r.error); };
  return (
    <div>
      <PageHeader title={t("collections")}><button className={btnAccent} onClick={() => setEdit({ slug: "", titleEn: "", titleBn: "", descEn: "", descBn: "", banner: "", productIds: [] })}><Plus size={14} />{t("newCollection")}</button></PageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{collections.map((c) => (
        <div key={c.id} className="overflow-hidden rounded-[4px] border border-line bg-surface"><div className="aspect-[16/10] bg-bg">{c.banner && <img src={c.banner} alt="" className="h-full w-full object-cover" />}</div>
          <div className="p-4"><p className="font-semibold">{c.titleEn}</p><p className="text-xs text-muted">{c.titleBn} · {c.productIds.length} {t("products").toLowerCase()}</p>
            <div className="mt-3 flex gap-2"><button className={btnGhost} onClick={() => setEdit(c)}><Pencil size={13} />{t("edit")}</button><button className={`${btnGhost} text-sale`} onClick={async () => { if (await confirmDialog({ title: `${t("delete")} ${c.titleEn}?`, danger: true })) done(await deleteCollection(c.id!)); }}><Trash2 size={13} /></button></div></div></div>))}
      </div>
      <h2 className="mb-3 mt-10 font-display text-xl font-bold">{t("categories")}</h2>
      <div className="overflow-hidden rounded-[4px] border border-line bg-surface"><table className="w-full text-sm"><tbody>{categories.map((c) => <tr key={c.id} className="border-b border-line last:border-0"><td className="w-14 p-2"><span className="block h-10 w-10 bg-bg">{c.image && <img src={c.image} alt="" className="h-full w-full object-contain" />}</span></td><td>{c.nameEn}</td><td className="text-muted">{c.nameBn}</td><td className="font-mono text-xs text-muted">{c.slug}</td><td className="p-2 text-right"><button className="rounded p-1.5 hover:bg-bg" onClick={() => setCat(c)} aria-label={t("edit")}><Pencil size={14} /></button><button className="rounded p-1.5 text-sale hover:bg-bg" aria-label={t("delete")} onClick={async () => { if (await confirmDialog({ title: `${t("delete")} ${c.nameEn}?`, danger: true })) done(await deleteCategory(c.id!)); }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div>
      <button className={`${btnGhost} mt-3`} onClick={() => setCat({ slug: "", nameEn: "", nameBn: "", image: "" })}><Plus size={14} />{t("newCategory")}</button>
      {edit && <Modal title={edit.id ? edit.titleEn : t("newCollection")} onClose={() => setEdit(null)} onSave={async () => { setBusy(true); done(await saveCollection(edit)); }} busy={busy}>
        <BiInput label={t("title")} en={edit.titleEn} bn={edit.titleBn} onChange={(en, bn) => setEdit({ ...edit, titleEn: en, titleBn: bn })} />
        <Field label={t("slug")}><input value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} className={`${inputCls} font-mono`} placeholder="auto" /></Field>
        <BiInput label={t("description")} en={edit.descEn} bn={edit.descBn} onChange={(en, bn) => setEdit({ ...edit, descEn: en, descBn: bn })} multiline />
        <ImageField label={t("banner")} value={edit.banner} onChange={(v) => setEdit({ ...edit, banner: v })} />
        <Field label={t("assignProducts")}><div className="max-h-48 space-y-1 overflow-y-auto rounded-[3px] border border-line p-2">{products.map((p) => <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.productIds.includes(p.id)} onChange={(e) => setEdit({ ...edit, productIds: e.target.checked ? [...edit.productIds, p.id] : edit.productIds.filter((x) => x !== p.id) })} />{p.name}{p.collectionId && p.collectionId !== edit.id && <span className="text-[10px] text-muted">({collections.find((c) => c.id === p.collectionId)?.titleEn})</span>}</label>)}</div></Field>
      </Modal>}
      {cat && <Modal title={cat.id ? cat.nameEn : t("newCategory")} onClose={() => setCat(null)} onSave={async () => { setBusy(true); done(await saveCategory(cat)); }} busy={busy}>
        <BiInput label={t("name")} en={cat.nameEn} bn={cat.nameBn} onChange={(en, bn) => setCat({ ...cat, nameEn: en, nameBn: bn })} />
        <Field label={t("slug")}><input value={cat.slug} onChange={(e) => setCat({ ...cat, slug: e.target.value })} className={`${inputCls} font-mono`} placeholder="auto" /></Field>
        <ImageField label="Image" value={cat.image} onChange={(v) => setCat({ ...cat, image: v })} />
      </Modal>}
    </div>
  );
}
export function Modal({ title, children, onClose, onSave, busy }: { title: string; children: React.ReactNode; onClose: () => void; onSave: () => void; busy?: boolean }) {
  const { t } = useT();
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-[4px] border border-line bg-surface" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="font-semibold">{title}</h2><button type="button" onClick={onClose} aria-label={t("close")}><X size={18} /></button></div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">{children}</div>
        <div className="flex justify-end gap-2 border-t border-line p-4"><button type="button" className={btnGhost} onClick={onClose}>{t("cancel")}</button><button disabled={busy} className={btnPrimary}>{busy ? t("saving") : t("save")}</button></div>
      </form>
    </div>
  );
}

export function MessagesList({ rows }: { rows: { id: number; name: string; email: string; phone: string; subject: string; body: string; read: boolean; createdAt: string }[] }) {
  const { t } = useT(); const router = useRouter();
  const [items, setItems] = useState(rows); const [open, setOpen] = useState<number | null>(null);
  useEffect(() => setItems(rows), [rows]);
  const toggle = async (id: number, read: boolean) => { setItems(items.map((m) => (m.id === id ? { ...m, read } : m))); const r = await setMessageRead(id, read); if (!r.ok) toast.error(r.error); router.refresh(); };
  return (
    <div>
      <PageHeader title={t("messages")} sub={`${items.filter((m) => !m.read).length} ${t("unread").toLowerCase()}`} />
      {!items.length ? <Empty text={t("empty")} /> : <div className="divide-y divide-line rounded-[4px] border border-line bg-surface">{items.map((m) => (
        <div key={m.id} className="p-4">
          <div className="flex cursor-pointer items-start gap-3" onClick={() => { setOpen(open === m.id ? null : m.id); if (!m.read) toggle(m.id, true); }}>
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${m.read ? "bg-transparent" : "bg-accent ring-1 ring-ink"}`} />
            <div className="min-w-0 flex-1"><p className={`text-sm ${m.read ? "" : "font-semibold"}`}>{m.name} <span className="font-normal text-muted">· {m.email}</span></p><p className="truncate text-sm text-muted">{m.subject || m.body}</p></div>
            <span className="shrink-0 text-xs text-muted">{date(m.createdAt)}</span>
          </div>
          {open === m.id && <div className="ml-5 mt-3 space-y-3"><p className="whitespace-pre-wrap rounded-[3px] bg-bg p-3 text-sm">{m.body}</p>{m.phone && <p className="font-mono text-xs">{m.phone}</p>}
            <div className="flex gap-2"><a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className={btnGhost}><Mail size={13} />Reply</a><button className={btnGhost} onClick={() => toggle(m.id, !m.read)}><MailOpen size={13} />{m.read ? t("markUnread") : t("markRead")}</button>
              <button className={`${btnGhost} text-sale`} onClick={async () => { if (await confirmDialog({ title: `${t("delete")}?`, danger: true })) { await deleteMessage(m.id); setItems(items.filter((x) => x.id !== m.id)); toast.success(t("delete")); } }}><Trash2 size={13} />{t("delete")}</button></div></div>}
        </div>))}</div>}
    </div>
  );
}

export function SubscribersList({ rows }: { rows: { id: number; email: string; createdAt: string }[] }) {
  const { t } = useT(); const [items, setItems] = useState(rows); const [q, setQ] = useState("");
  return (
    <div>
      <PageHeader title={t("subscribers")} sub={`${items.length}`}><a href="/api/admin/export?type=subscribers" className={btnGhost}><Download size={14} />{t("export")}</a></PageHeader>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={`${inputCls} mb-4 max-w-xs`} />
      {!items.length ? <Empty text={t("empty")} /> : <div className="rounded-[4px] border border-line bg-surface"><table className="w-full text-sm"><tbody>{items.filter((s) => s.email.includes(q.toLowerCase())).map((s) => <tr key={s.id} className="border-b border-line last:border-0"><td className="p-3">{s.email}</td><td className="text-xs text-muted">{date(s.createdAt)}</td><td className="p-2 text-right"><button className="rounded p-1.5 text-sale hover:bg-bg" aria-label={t("delete")} onClick={async () => { if (await confirmDialog({ title: `${t("delete")} ${s.email}?`, danger: true })) { await deleteSubscriber(s.id); setItems(items.filter((x) => x.id !== s.id)); toast.success(t("delete")); } }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div>}
    </div>
  );
}

type Coupon = { id?: number; code: string; type: string; value: number; minOrder: number; expiresAt: string | null; usageLimit: number | null; used?: number; active: boolean };
export function CouponsManager({ rows }: { rows: Coupon[] }) {
  const { t } = useT(); const router = useRouter(); const [edit, setEdit] = useState<Coupon | null>(null); const [busy, setBusy] = useState(false);
  return (
    <div>
      <PageHeader title={t("coupons")}><button className={btnAccent} onClick={() => setEdit({ code: "", type: "percent", value: 10, minOrder: 0, expiresAt: null, usageLimit: null, active: true })}><Plus size={14} />{t("add")}</button></PageHeader>
      <div className="overflow-x-auto rounded-[4px] border border-line bg-surface"><table className="w-full min-w-[640px] text-sm"><thead className="border-b border-line text-left text-xs text-muted"><tr><th className="p-3">{t("code")}</th><th>{t("value")}</th><th>{t("minOrder")}</th><th>{t("expires")}</th><th>{t("used")}</th><th>{t("status")}</th><th /></tr></thead>
        <tbody>{rows.map((c) => <tr key={c.id} className="border-b border-line last:border-0"><td className="p-3 font-mono font-semibold">{c.code}</td><td className="font-mono">{c.type === "percent" ? `${c.value}%` : money(c.value)}</td><td className="font-mono">{c.minOrder ? money(c.minOrder) : "—"}</td><td className="text-xs">{c.expiresAt ? c.expiresAt.slice(0, 10) : "—"}</td><td className="font-mono">{c.used}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
          <td><Toggle checked={c.active} onChange={async (v) => { const r = await saveCoupon({ ...c, active: v }); if (r.ok) { toast.success(t("saved")); router.refresh(); } else toast.error(r.error); }} /></td>
          <td className="p-2 text-right"><button className="rounded p-1.5 hover:bg-bg" onClick={() => setEdit(c)} aria-label={t("edit")}><Pencil size={14} /></button><button className="rounded p-1.5 text-sale hover:bg-bg" aria-label={t("delete")} onClick={async () => { if (await confirmDialog({ title: `${t("delete")} ${c.code}?`, danger: true })) { await deleteCoupon(c.id!); toast.success(t("delete")); router.refresh(); } }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div>
      {edit && <Modal title={edit.id ? edit.code : t("add")} busy={busy} onClose={() => setEdit(null)} onSave={async () => { setBusy(true); const r = await saveCoupon(edit); setBusy(false); if (r.ok) { toast.success(t("saved")); setEdit(null); router.refresh(); } else toast.error(r.error); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("code")}><input required value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} className={`${inputCls} font-mono`} /></Field>
          <Field label={t("type")}><select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })} className={inputCls}><option value="percent">{t("percent")}</option><option value="fixed">{t("fixed")} (৳)</option></select></Field>
          <Field label={t("value")}><input type="number" min={1} value={edit.value} onChange={(e) => setEdit({ ...edit, value: Number(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
          <Field label={`${t("minOrder")} (৳)`}><input type="number" min={0} value={edit.minOrder} onChange={(e) => setEdit({ ...edit, minOrder: Number(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
          <Field label={t("expires")}><input type="date" value={edit.expiresAt?.slice(0, 10) || ""} onChange={(e) => setEdit({ ...edit, expiresAt: e.target.value || null })} className={inputCls} /></Field>
          <Field label={t("usageLimit")}><input type="number" min={0} value={edit.usageLimit ?? ""} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value ? Number(e.target.value) : null })} className={`${inputCls} font-mono`} /></Field>
        </div>
        <Toggle checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label={t("enabled")} />
      </Modal>}
    </div>
  );
}
