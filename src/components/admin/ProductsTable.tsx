"use client";
/** Products table: tabs, search/filter/sort/pagination, inline price editing, bulk actions, bulk price tool with preview, trash + undo, CSV. */
import Link from "next/link";
import { useMemo, useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Copy, Trash2, Pencil, Star, RotateCcw, Undo2, Download, Upload, Percent, X } from "lucide-react";
import { useT, PageHeader, inputCls, btnGhost, btnPrimary, btnAccent, btnDanger, Badge, confirmDialog, Empty } from "./ui";
import { updatePrice, duplicateProduct, bulkProducts, applyBulkPrice, undoLastBulk } from "@/app/admin/actions";
import { applyOp, BULK_OPS, type BulkOp } from "@/lib/pricing";
import { discountPct } from "@/lib/format";
import type { AdminKey } from "@/lib/admin-i18n";

type Row = { id: number; name: string; slug: string; sku: string; categoryId: number | null; price: number; oldPrice: number | null; status: string; featured: boolean; deletedAt: string | null; createdAt: string; thumb: string; stock: number };
const OP_LABEL: Record<BulkOp, AdminKey> = { incPct: "increasePct", decPct: "decreasePct", incFixed: "increaseFixed", decFixed: "decreaseFixed", set: "setExact", sale: "startSale", endSale: "endSale" };

function InlineMoney({ value, onSave, placeholder }: { value: number | null; onSave: (v: number | null) => Promise<boolean>; placeholder?: string }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value?.toString() || "");
  useEffect(() => setV(value?.toString() || ""), [value]);
  if (!edit) return <button onClick={() => setEdit(true)} className="rounded px-1.5 py-1 font-mono text-sm hover:bg-bg hover:ring-1 hover:ring-line" title="Click to edit">{value != null ? `৳${value.toLocaleString()}` : <span className="text-muted">{placeholder || "—"}</span>}</button>;
  const commit = async () => { const n = v.trim() === "" ? null : Math.round(Number(v)); if (n !== null && (!Number.isFinite(n) || n < 0)) { toast.error("Invalid number"); return; } if (await onSave(n)) setEdit(false); };
  return <input autoFocus value={v} inputMode="numeric" onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ""))} onBlur={() => setEdit(false)} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setV(value?.toString() || ""); setEdit(false); } }} className="h-8 w-24 rounded-[3px] border border-ink bg-surface px-2 font-mono text-sm outline-none" />;
}

export function ProductsTable({ rows: initial, categories, undoLabel }: { rows: Row[]; categories: { id: number; name: string }[]; undoLabel: string | null }) {
  const { t } = useT();
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  useEffect(() => setRows(initial), [initial]);
  const [tab, setTab] = useState<"all" | "active" | "draft" | "archived" | "trash">("all");
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [sort, setSort] = useState("newest"); const [page, setPage] = useState(1);
  const [sel, setSel] = useState<number[]>([]);
  const [bulk, setBulk] = useState(false);
  const [pending, start] = useTransition();
  const PER = 15;
  const list = useMemo(() => {
    let r = rows.filter((x) => (tab === "trash" ? x.deletedAt : !x.deletedAt && (tab === "all" || x.status === tab)));
    if (q) r = r.filter((x) => `${x.name} ${x.sku}`.toLowerCase().includes(q.toLowerCase()));
    if (cat) r = r.filter((x) => String(x.categoryId) === cat);
    return [...r].sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "price" ? a.price - b.price : sort === "stock" ? a.stock - b.stock : b.createdAt.localeCompare(a.createdAt));
  }, [rows, tab, q, cat, sort]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const view = list.slice((page - 1) * PER, page * PER);
  useEffect(() => { setPage(1); setSel([]); }, [tab, q, cat]);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => start(async () => { const r = await fn(); if (r.ok) { toast.success(msg); setSel([]); router.refresh(); } else toast.error(r.error); });
  const savePrice = async (row: Row, price: number | null, oldPrice: number | null) => {
    if (price == null) { toast.error("Price is required"); return false; }
    const prev = rows; setRows(rows.map((r) => (r.id === row.id ? { ...r, price, oldPrice } : r)));
    const res = await updatePrice(row.id, price, oldPrice);
    if (!res.ok) { setRows(prev); toast.error(res.error); return false; }
    toast.success(`${row.name}: ৳${price.toLocaleString()}${oldPrice && oldPrice > price ? ` (−${discountPct(price, oldPrice)}%)` : ""}`); return true;
  };
  const counts = { all: rows.filter((r) => !r.deletedAt).length, active: rows.filter((r) => !r.deletedAt && r.status === "active").length, draft: rows.filter((r) => !r.deletedAt && r.status === "draft").length, archived: rows.filter((r) => !r.deletedAt && r.status === "archived").length, trash: rows.filter((r) => r.deletedAt).length };
  return (
    <div>
      <PageHeader title={t("products")}>
        {undoLabel && <button className={btnGhost} disabled={pending} onClick={async () => { if (await confirmDialog({ title: t("undo"), body: undoLabel })) run(undoLastBulk, t("undo")); }}><Undo2 size={14} />{t("undo")}</button>}
        <a href="/api/admin/export?type=products" className={btnGhost}><Download size={14} />{t("export")}</a>
        <label className={`${btnGhost} cursor-pointer`}><Upload size={14} />{t("import")}<input type="file" accept=".csv" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append("file", f); const r = await fetch("/api/admin/import", { method: "POST", body: fd }); const j = await r.json(); if (r.ok) { toast.success(`Imported: ${j.created} new, ${j.updated} updated`); router.refresh(); } else toast.error(j.error); e.target.value = ""; }} /></label>
        <button className={btnGhost} onClick={() => setBulk(true)}><Percent size={14} />{t("bulkPrice")}</button>
        <Link href="/admin/products/new" className={btnAccent}><Plus size={14} />{t("addProduct")}</Link>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-1 border-b border-line">{(["all", "active", "draft", "archived", "trash"] as const).map((k) => <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-ink font-medium" : "border-transparent text-muted"}`}>{t(k)} <span className="font-mono text-xs text-muted">{counts[k]}</span></button>)}</div>
      {tab === "trash" && <p className="mb-3 text-xs text-muted">{t("trashNote")}</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={`${inputCls} max-w-xs`} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} !w-auto`}><option value="">{t("category")}: {t("all")}</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputCls} !w-auto`}><option value="newest">Newest</option><option value="name">{t("name")}</option><option value="price">{t("price")}</option><option value="stock">{t("stock")}</option></select>
      </div>
      {sel.length > 0 && (
        <div className="sticky top-16 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-[4px] border border-ink bg-surface p-2 text-sm shadow-lg">
          <span className="px-2 font-medium">{sel.length} {t("selected")}</span>
          {tab === "trash" ? (<>
            <button className={btnGhost} onClick={() => run(() => bulkProducts(sel, "restore"), t("restore"))}><RotateCcw size={14} />{t("restore")}</button>
            <button className={btnDanger} onClick={async () => { if (await confirmDialog({ title: t("deletePermanently"), body: t("cannotUndo"), danger: true })) run(() => bulkProducts(sel, "destroy"), t("deletePermanently")); }}><Trash2 size={14} />{t("deletePermanently")}</button>
          </>) : (<>
            <button className={btnGhost} onClick={() => run(() => bulkProducts(sel, "publish"), t("publish"))}>{t("publish")}</button>
            <button className={btnGhost} onClick={() => run(() => bulkProducts(sel, "unpublish"), t("unpublish"))}>{t("unpublish")}</button>
            <button className={btnGhost} onClick={() => run(() => bulkProducts(sel, "feature"), t("feature"))}>{t("feature")}</button>
            <button className={btnGhost} onClick={() => run(() => bulkProducts(sel, "unfeature"), t("unfeature"))}>{t("unfeature")}</button>
            <button className={btnGhost} onClick={() => setBulk(true)}><Percent size={14} />{t("bulkPrice")}</button>
            <button className={btnDanger} onClick={async () => { if (await confirmDialog({ title: `${t("trash")} ${sel.length}?`, body: t("trashNote"), danger: true })) run(() => bulkProducts(sel, "trash"), t("trash")); }}><Trash2 size={14} />{t("trash")}</button>
          </>)}
          <button className="ml-auto p-1" onClick={() => setSel([])} aria-label={t("close")}><X size={16} /></button>
        </div>
      )}
      {view.length === 0 ? <Empty text={t("empty")} /> : (
        <div className="overflow-x-auto rounded-[4px] border border-line bg-surface">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-line text-left text-xs text-muted"><tr>
              <th className="w-10 p-3"><input type="checkbox" aria-label="Select all" checked={view.length > 0 && view.every((r) => sel.includes(r.id))} onChange={(e) => setSel(e.target.checked ? [...new Set([...sel, ...view.map((r) => r.id)])] : sel.filter((id) => !view.some((r) => r.id === id)))} /></th>
              <th className="p-3">{t("name")}</th><th>{t("category")}</th><th>{t("price")}</th><th>{t("oldPrice")}</th><th>{t("stock")}</th><th>{t("status")}</th><th>{t("featured")}</th><th className="p-3 text-right">{t("actions")}</th></tr></thead>
            <tbody>{view.map((r) => (
              <tr key={r.id} className={`border-b border-line last:border-0 hover:bg-bg/60 ${sel.includes(r.id) ? "bg-accent/10" : ""}`}>
                <td className="p-3"><input type="checkbox" aria-label={`Select ${r.name}`} checked={sel.includes(r.id)} onChange={(e) => setSel(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))} /></td>
                <td className="p-3"><Link href={`/admin/products/${r.id}`} className="flex items-center gap-3"><span className="h-12 w-10 shrink-0 overflow-hidden rounded-[2px] bg-bg">{r.thumb && <img src={r.thumb} alt="" className="h-full w-full object-contain" />}</span><span><span className="block font-medium hover:underline">{r.name}</span><span className="font-mono text-[11px] text-muted">{r.sku}</span></span></Link></td>
                <td className="text-muted">{categories.find((c) => c.id === r.categoryId)?.name || "—"}</td>
                <td><InlineMoney value={r.price} onSave={(v) => savePrice(r, v, r.oldPrice)} /></td>
                <td><div className="flex items-center gap-1"><InlineMoney value={r.oldPrice} placeholder="+ add" onSave={(v) => savePrice(r, r.price, v)} />{discountPct(r.price, r.oldPrice) > 0 && <Badge tone="sale">-{discountPct(r.price, r.oldPrice)}%</Badge>}</div></td>
                <td className={`font-mono ${r.stock === 0 ? "text-sale" : ""}`}>{r.stock}</td>
                <td><Badge tone={r.status === "active" ? "success" : r.status === "draft" ? "muted" : "ink"}>{t(r.status as AdminKey)}</Badge></td>
                <td><button aria-label={t("featured")} disabled={!!r.deletedAt} onClick={() => { setRows(rows.map((x) => (x.id === r.id ? { ...x, featured: !x.featured } : x))); run(() => bulkProducts([r.id], r.featured ? "unfeature" : "feature"), r.featured ? t("unfeature") : t("feature")); }}><Star size={16} className={r.featured ? "fill-accent text-ink" : "text-muted"} /></button></td>
                <td className="p-3"><div className="flex justify-end gap-1">
                  {r.deletedAt ? <button title={t("restore")} className="rounded p-1.5 hover:bg-bg" onClick={() => run(() => bulkProducts([r.id], "restore"), t("restore"))}><RotateCcw size={15} /></button> : <>
                    <Link title={t("edit")} href={`/admin/products/${r.id}`} className="rounded p-1.5 hover:bg-bg"><Pencil size={15} /></Link>
                    <button title={t("duplicate")} className="rounded p-1.5 hover:bg-bg" onClick={() => run(() => duplicateProduct(r.id), t("duplicate"))}><Copy size={15} /></button>
                    <button title={t("delete")} className="rounded p-1.5 text-sale hover:bg-bg" onClick={async () => { if (await confirmDialog({ title: `${t("trash")}: ${r.name}?`, body: t("trashNote"), danger: true })) run(() => bulkProducts([r.id], "trash"), t("trash")); }}><Trash2 size={15} /></button></>}
                </div></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {pages > 1 && <div className="mt-4 flex items-center justify-end gap-2 text-sm"><button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="font-mono text-xs">{page} / {pages}</span><button className={btnGhost} disabled={page >= pages} onClick={() => setPage(page + 1)}>→</button></div>}
      {bulk && <BulkPrice rows={rows.filter((r) => !r.deletedAt)} selected={sel} categories={categories} onClose={() => setBulk(false)} onDone={() => { setBulk(false); setSel([]); router.refresh(); }} />}
    </div>
  );
}

function BulkPrice({ rows, selected, categories, onClose, onDone }: { rows: Row[]; selected: number[]; categories: { id: number; name: string }[]; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const [scope, setScope] = useState<"selected" | "all" | "category">(selected.length ? "selected" : "all");
  const [cat, setCat] = useState(String(categories[0]?.id || ""));
  const [op, setOp] = useState<BulkOp>("incPct");
  const [value, setValue] = useState(10);
  const [busy, setBusy] = useState(false);
  const target = rows.filter((r) => (scope === "selected" ? selected.includes(r.id) : scope === "category" ? String(r.categoryId) === cat : true));
  const preview = target.map((r) => ({ r, n: applyOp({ price: r.price, oldPrice: r.oldPrice }, op, value) }));
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-[4px] border border-line bg-surface" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t("bulkPrice")}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="font-semibold">{t("bulkPrice")}</h2><button onClick={onClose} aria-label={t("close")}><X size={18} /></button></div>
        <div className="grid gap-3 border-b border-line p-5 md:grid-cols-3">
          <label className="text-xs text-muted">{t("scope")}<select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} className={`${inputCls} mt-1`}>{selected.length > 0 && <option value="selected">{t("selectedProducts")} ({selected.length})</option>}<option value="all">{t("allProducts")}</option><option value="category">{t("byCategory")}</option></select></label>
          {scope === "category" && <label className="text-xs text-muted">{t("category")}<select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} mt-1`}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
          <label className="text-xs text-muted">{t("action")}<select value={op} onChange={(e) => setOp(e.target.value as BulkOp)} className={`${inputCls} mt-1`}>{BULK_OPS.map((o) => <option key={o} value={o}>{t(OP_LABEL[o])}</option>)}</select></label>
          {op !== "endSale" && <label className="text-xs text-muted">{t("value")}{["incPct", "decPct", "sale"].includes(op) ? " (%)" : " (৳)"}<input type="number" min={0} value={value} onChange={(e) => setValue(Number(e.target.value))} className={`${inputCls} mt-1 font-mono`} /></label>}
        </div>
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-sm"><thead className="sticky top-0 bg-surface text-left text-xs text-muted"><tr className="border-b border-line"><th className="px-5 py-2">{t("name")}</th><th>{t("before")}</th><th>{t("after")}</th></tr></thead>
            <tbody>{preview.map(({ r, n }) => <tr key={r.id} className="border-b border-line"><td className="px-5 py-2">{r.name}</td>
              <td className="font-mono text-xs">৳{r.price.toLocaleString()}{r.oldPrice && r.oldPrice > r.price ? <s className="ml-1 text-muted">৳{r.oldPrice.toLocaleString()}</s> : ""}</td>
              <td className="font-mono text-xs"><b className={n.price !== r.price ? "text-ink" : "text-muted"}>৳{n.price.toLocaleString()}</b>{n.oldPrice && n.oldPrice > n.price ? <><s className="ml-1 text-muted">৳{n.oldPrice.toLocaleString()}</s> <span className="text-sale">-{discountPct(n.price, n.oldPrice)}%</span></> : ""}</td></tr>)}</tbody></table>
          {!preview.length && <p className="p-8 text-center text-sm text-muted">{t("empty")}</p>}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line p-4"><span className="text-xs text-muted">{preview.length} · {t("undo")} ✓</span>
          <div className="flex gap-2"><button className={btnGhost} onClick={onClose}>{t("cancel")}</button>
            <button className={btnPrimary} disabled={busy || !preview.length} onClick={async () => { if (!(await confirmDialog({ title: `${t("apply")}: ${t(OP_LABEL[op])} → ${preview.length}`, body: t("areYouSure") }))) return; setBusy(true); const r = await applyBulkPrice(preview.map((p) => p.r.id), op, value); setBusy(false); if (r.ok) { toast.success(`${t("saved")} · ${r.data}`); onDone(); } else toast.error(r.error); }}>{t("apply")}</button></div></div>
      </div>
    </div>
  );
}
