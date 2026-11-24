"use client";
/** Add / edit product form with bilingual fields, image manager, colors, sizes/stock, pricing preview. */
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Trash2, Plus, Wand2, Loader2, ExternalLink } from "lucide-react";
import { useT, PageHeader, Card, Field, BiInput, Toggle, Dropzone, uploadFiles, inputCls, btnGhost, btnAccent, confirmDialog, Badge } from "./ui";
import { saveProduct, createCategory, createCollection, bulkProducts, type ProductInput } from "@/app/admin/actions";
import { removeBackground } from "@/lib/bg-remove";
import { discountPct, slugify } from "@/lib/format";
import type { AdminKey } from "@/lib/admin-i18n";

type Opt = { id: number; name: string };
const TYPES = ["front", "backSide", "hanger", "gallery"] as const;
const typeKey = (ty: string) => (ty === "back" ? "backSide" : ty) as AdminKey;

export function ProductForm({ initial, categories: cats0, collections: cols0 }: { initial: ProductInput; categories: Opt[]; collections: Opt[] }) {
  const { t } = useT();
  const router = useRouter();
  const [p, setP] = useState<ProductInput>(initial);
  const [cats, setCats] = useState(cats0); const [cols, setCols] = useState(cols0);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [pending, start] = useTransition();
  const [bgBusy, setBgBusy] = useState<number | null>(null);
  const dirty = useMemo(() => JSON.stringify(p) !== JSON.stringify(initial), [p, initial]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); } }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((x) => ({ ...x, [k]: v }));
  const pct = discountPct(p.price, p.oldPrice);

  const addImages = async (files: File[]) => {
    const up = await uploadFiles(files);
    if (!up.length) return;
    setP((x) => {
      const has = (ty: string) => x.images.some((i) => i.type === ty);
      const add = up.map((u, i) => ({ url: u.url, type: !has("front") && i === 0 ? "front" : !has("back") && i === 1 ? "back" : !has("hanger") && i === 2 ? "hanger" : "gallery" }));
      return { ...x, images: [...x.images, ...add] };
    });
    toast.success(`${up.length} ${t("images").toLowerCase()} ✓`);
  };
  const move = (i: number, d: number) => setP((x) => { const a = [...x.images]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, images: a }; });
  const setType = (i: number, ty: string) => setP((x) => ({ ...x, images: x.images.map((im, k) => (k === i ? { ...im, type: ty } : ty !== "gallery" && im.type === ty ? { ...im, type: "gallery" } : im)) }));
  const cutout = async (i: number) => {
    setBgBusy(i);
    try { const f = await removeBackground(p.images[i].url); const [u] = await uploadFiles([f]); if (u) { setP((x) => ({ ...x, images: [...x.images.map((im) => (im.type === "hanger" ? { ...im, type: "gallery" } : im)), { url: u.url, type: "hanger" }] })); toast.success(`${t("removeBg")} ✓ → ${t("hanger")}`); } }
    catch { toast.error("Could not process this image"); } finally { setBgBusy(null); }
  };
  const submit = () => start(async () => {
    const r = await saveProduct({ ...p, slug: p.slug || slugify(p.nameEn) });
    if (r.ok) { toast.success(t("saved")); if (!p.id) router.replace(`/admin/products/${r.data}`); else router.refresh(); setP((x) => ({ ...x, id: r.data })); }
    else toast.error(r.error);
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="pb-24">
      <PageHeader title={p.id ? p.nameEn || t("edit") : t("addProduct")} sub={dirty ? t("unsaved") : undefined}>
        <Link href="/admin/products" className={btnGhost}><ArrowLeft size={14} />{t("back")}</Link>
        {p.id && <a href={`/en/product/${p.slug}`} target="_blank" className={btnGhost}><ExternalLink size={14} />{t("preview")}</a>}
        {p.id && <button type="button" className={`${btnGhost} text-sale`} onClick={async () => { if (await confirmDialog({ title: `${t("trash")}?`, body: t("trashNote"), danger: true })) { const r = await bulkProducts([p.id!], "trash"); if (r.ok) { toast.success(t("trash")); router.push("/admin/products"); } } }}><Trash2 size={14} />{t("delete")}</button>}
        <button disabled={pending} className={btnAccent}>{pending && <Loader2 size={14} className="animate-spin" />}{t("save")}</button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title={t("details")}>
            <div className="space-y-4">
              <BiInput label={t("name")} en={p.nameEn} bn={p.nameBn} onChange={(en, bn) => { setP((x) => ({ ...x, nameEn: en, nameBn: bn, slug: slugTouched ? x.slug : slugify(en) })); }} />
              <Field label={t("slug")}><input value={p.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={`${inputCls} font-mono`} /></Field>
              <BiInput label={t("short")} en={p.shortEn} bn={p.shortBn} onChange={(en, bn) => setP((x) => ({ ...x, shortEn: en, shortBn: bn }))} multiline rows={2} />
              <BiInput label={t("long")} en={p.descEn} bn={p.descBn} onChange={(en, bn) => setP((x) => ({ ...x, descEn: en, descBn: bn }))} multiline rows={5} />
              <BiInput label={t("care")} en={p.careEn} bn={p.careBn} onChange={(en, bn) => setP((x) => ({ ...x, careEn: en, careBn: bn }))} multiline rows={2} />
            </div>
          </Card>
          <Card title={t("images")}>
            <Dropzone label={t("dropImages")} onFiles={addImages} />
            <p className="mt-2 text-[11px] text-muted">{t("hangerHelp")}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {p.images.map((im, i) => (
                <div key={`${im.url}-${i}`} className="group overflow-hidden rounded-[3px] border border-line bg-bg">
                  <div className="relative aspect-[4/5] bg-[conic-gradient(var(--border)_25%,transparent_0_50%,var(--border)_0_75%,transparent_0)] bg-[length:16px_16px]"><img src={im.url} alt="" className="absolute inset-0 h-full w-full object-contain p-2" />
                    <span className="absolute left-1.5 top-1.5"><Badge tone={im.type === "gallery" ? "muted" : "accent"}>{t(typeKey(im.type))}</Badge></span></div>
                  <div className="space-y-1.5 p-2">
                    <select value={im.type} onChange={(e) => setType(i, e.target.value)} className={`${inputCls} !h-8 text-xs`} aria-label={t("type")}>{TYPES.map((ty) => <option key={ty} value={ty === "backSide" ? "back" : ty}>{t(ty)}</option>)}</select>
                    <div className="flex items-center justify-between">
                      <div className="flex"><button type="button" onClick={() => move(i, -1)} className="rounded p-1 hover:bg-surface" aria-label="Move left"><ArrowLeft size={13} /></button><button type="button" onClick={() => move(i, 1)} className="rounded p-1 hover:bg-surface" aria-label="Move right"><ArrowRight size={13} /></button></div>
                      <button type="button" title={t("removeBg")} disabled={bgBusy !== null || im.url.endsWith(".svg")} onClick={() => cutout(i)} className="rounded p-1 hover:bg-surface disabled:opacity-30">{bgBusy === i ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}</button>
                      <button type="button" onClick={() => setP((x) => ({ ...x, images: x.images.filter((_, k) => k !== i) }))} className="rounded p-1 text-sale hover:bg-surface" aria-label={t("delete")}><Trash2 size={13} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card title={t("sizes")}>
            <div className="space-y-2">{p.variants.map((v, i) => (
              <div key={i} className="flex items-center gap-2">
                <input value={v.size} onChange={(e) => set("variants", p.variants.map((x, k) => (k === i ? { ...x, size: e.target.value } : x)))} className={`${inputCls} !w-28 font-mono`} aria-label={t("sizes")} />
                <input type="number" min={0} value={v.stock} onChange={(e) => set("variants", p.variants.map((x, k) => (k === i ? { ...x, stock: Number(e.target.value) } : x)))} className={`${inputCls} !w-28 font-mono`} aria-label={t("stock")} />
                {v.stock === 0 && <Badge tone="sale">0</Badge>}
                <button type="button" onClick={() => set("variants", p.variants.filter((_, k) => k !== i))} className="ml-auto rounded p-1.5 text-sale hover:bg-bg" aria-label={t("delete")}><Trash2 size={14} /></button>
              </div>))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["S", "M", "L", "XL", "2XL", "One Size"].filter((sz) => !p.variants.some((v) => v.size === sz)).map((sz) => <button type="button" key={sz} onClick={() => set("variants", [...p.variants, { size: sz, stock: 10 }])} className={`${btnGhost} !h-8 font-mono text-xs`}>+ {sz}</button>)}
              <button type="button" onClick={() => set("variants", [...p.variants, { size: "Custom", stock: 0 }])} className={`${btnGhost} !h-8 text-xs`}><Plus size={12} />{t("addSize")}</button>
            </div>
          </Card>
          <Card title={t("colors")}>
            <div className="space-y-2">{p.colors.map((c, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input type="color" value={c.hex} onChange={(e) => set("colors", p.colors.map((x, k) => (k === i ? { ...x, hex: e.target.value } : x)))} className="h-10 w-12 cursor-pointer rounded border border-line bg-surface" aria-label="Hex" />
                <input value={c.hex} onChange={(e) => set("colors", p.colors.map((x, k) => (k === i ? { ...x, hex: e.target.value } : x)))} className={`${inputCls} !w-28 font-mono`} />
                <input value={c.name} placeholder="Name (EN)" onChange={(e) => set("colors", p.colors.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} className={`${inputCls} !w-40`} />
                <input value={c.nameBn || ""} placeholder="নাম (বাংলা)" onChange={(e) => set("colors", p.colors.map((x, k) => (k === i ? { ...x, nameBn: e.target.value } : x)))} className={`${inputCls} !w-40`} />
                <button type="button" onClick={() => set("colors", p.colors.filter((_, k) => k !== i))} className="rounded p-1.5 text-sale hover:bg-bg" aria-label={t("delete")}><Trash2 size={14} /></button>
              </div>))}
            </div>
            <button type="button" onClick={() => set("colors", [...p.colors, { name: "", nameBn: "", hex: "#111111" }])} className={`${btnGhost} mt-3 !h-8 text-xs`}><Plus size={12} />{t("addColor")}</button>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title={t("pricing")}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`${t("price")} (৳)`}><input type="number" min={0} required value={p.price} onChange={(e) => set("price", Math.round(Number(e.target.value)))} className={`${inputCls} font-mono`} /></Field>
              <Field label={`${t("oldPrice")} (৳)`}><input type="number" min={0} value={p.oldPrice ?? ""} onChange={(e) => set("oldPrice", e.target.value ? Math.round(Number(e.target.value)) : null)} className={`${inputCls} font-mono`} /></Field>
            </div>
            <div className="mt-4 rounded-[3px] border border-dashed border-line bg-bg p-4">
              <p className="mb-2 text-[11px] text-muted">{t("pricePreview")}</p>
              <p className="flex flex-wrap items-baseline gap-2 font-mono"><b className="text-xl">৳{(p.price || 0).toLocaleString()}</b>{pct > 0 && <><s className="text-sm text-muted">৳{p.oldPrice!.toLocaleString()}</s><span className="bg-sale px-1.5 py-0.5 text-[10px] font-semibold text-white">-{pct}%</span></>}</p>
            </div>
          </Card>
          <Card title={t("visibility")}>
            <div className="space-y-4">
              <Field label={t("status")}><select value={p.status} onChange={(e) => set("status", e.target.value)} className={inputCls}>{["active", "draft", "archived"].map((s) => <option key={s} value={s}>{t(s as AdminKey)}</option>)}</select></Field>
              <Toggle checked={p.featured} onChange={(v) => set("featured", v)} label={`${t("featured")} (home rail)`} />
              <Toggle checked={p.isNew} onChange={(v) => set("isNew", v)} label={t("isNew")} />
              <Toggle checked={p.bestseller} onChange={(v) => set("bestseller", v)} label={t("bestseller")} />
            </div>
          </Card>
          <Card title={t("category")}>
            <div className="space-y-4">
              <div className="flex gap-2"><select value={p.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)} className={inputCls} aria-label={t("category")}><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <button type="button" title={t("newCategory")} className={btnGhost} onClick={async () => { const n = prompt(t("newCategory")); if (!n) return; const r = await createCategory(n); if (r.ok && r.data) { setCats([...cats, { id: r.data.id, name: r.data.nameEn }]); set("categoryId", r.data.id); toast.success(t("saved")); } else if (!r.ok) toast.error(r.error); }}><Plus size={14} /></button></div>
              <div className="flex gap-2"><select value={p.collectionId ?? ""} onChange={(e) => set("collectionId", e.target.value ? Number(e.target.value) : null)} className={inputCls} aria-label={t("collection")}><option value="">— {t("collection")} —</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <button type="button" title={t("newCollection")} className={btnGhost} onClick={async () => { const n = prompt(t("newCollection")); if (!n) return; const r = await createCollection(n); if (r.ok && r.data) { setCols([...cols, { id: r.data.id, name: r.data.titleEn }]); set("collectionId", r.data.id); toast.success(t("saved")); } else if (!r.ok) toast.error(r.error); }}><Plus size={14} /></button></div>
              <Field label={t("sku")}><input value={p.sku} onChange={(e) => set("sku", e.target.value)} className={`${inputCls} font-mono`} /></Field>
              <Field label={t("tags")}><input value={p.tags} onChange={(e) => set("tags", e.target.value)} className={inputCls} /></Field>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
