"use client";
/** Site Content CMS: every registry text/image (EN+BN) with autosave & live preview, home sections, rail picker, navigation, journal, testimonials. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw, GripVertical, Eye, EyeOff, ArrowUp, ArrowDown, Trash2, Plus, Check, Loader2, RefreshCw, Pencil } from "lucide-react";
import { useT, PageHeader, Card, Field, BiInput, ImageField, inputCls, btnGhost, btnAccent, confirmDialog } from "./ui";
import { Modal } from "./Managers";
import { REGISTRY, GROUP_LABELS, GROUP_PREVIEW, type RegistryEntry } from "@/lib/content-registry";
import { saveContent, resetContent, saveHome, saveNav, saveJournal, deleteJournal, saveTestimonial, deleteTestimonial } from "@/app/admin/actions";
import type { HomeSettings, NavSettings, NavLink } from "@/lib/settings-defaults";

type Overrides = Record<string, { en: string; bn: string }>;
type Journal = { id?: number; slug: string; titleEn: string; titleBn: string; excerptEn: string; excerptBn: string; bodyEn: string; bodyBn: string; cover: string };
type Testi = { id?: number; nameEn: string; nameBn: string; quoteEn: string; quoteBn: string; location: string; rating: number };
const SECTION_LABEL: Record<string, string> = { rail: "Hero clothing rail", marquee: "Marquee band", newArrivals: "New arrivals", editorial: "Editorial split", categories: "Shop by category", bestsellers: "Bestsellers", lookbook: "Lookbook teaser", values: "Brand values", gallery: "Gallery strip", testimonials: "Testimonials", newsletter: "Newsletter CTA" };

function RichToolbar({ onWrap }: { onWrap: (a: string, b: string) => void }) {
  const tools: [string, string, string][] = [["B", "<strong>", "</strong>"], ["I", "<em>", "</em>"], ["H2", "<h2>", "</h2>"], ["P", "<p>", "</p>"], ["• List", "<ul><li>", "</li></ul>"], ["Link", '<a href="https://">', "</a>"]];
  return <div className="mb-1 flex flex-wrap gap-1">{tools.map(([l, a, b]) => <button type="button" key={l} onClick={() => onWrap(a, b)} className="rounded-[2px] border border-line px-1.5 py-0.5 font-mono text-[10px] hover:border-ink">{l}</button>)}</div>;
}
function RichArea({ value, onChange, lang }: { value: string; onChange: (v: string) => void; lang: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [prev, setPrev] = useState(false);
  const wrap = (a: string, b: string) => { const el = ref.current!; const s = el.selectionStart, e = el.selectionEnd; onChange(value.slice(0, s) + a + value.slice(s, e) + b + value.slice(e)); };
  return (
    <div>
      <div className="flex items-center justify-between"><RichToolbar onWrap={wrap} /><button type="button" onClick={() => setPrev(!prev)} className="text-[10px] text-muted underline">{prev ? "HTML" : "Preview"}</button></div>
      {prev ? <div className="rich max-h-64 overflow-y-auto rounded-[3px] border border-line bg-bg p-3 text-sm" dangerouslySetInnerHTML={{ __html: value }} /> : <textarea ref={ref} lang={lang} rows={8} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} h-auto py-2 font-mono text-xs`} />}
    </div>
  );
}

function FieldRow({ entry, value, onSaved }: { entry: RegistryEntry; value?: { en: string; bn: string }; onSaved: () => void }) {
  const { t } = useT();
  const [en, setEn] = useState(value?.en || entry.en);
  const [bn, setBn] = useState(value?.bn || entry.bn);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setState("saving");
    const id = setTimeout(async () => { const r = await saveContent(entry.key, en, bn); if (r.ok) { setState("saved"); onSaved(); } else { setState("idle"); toast.error(r.error); } }, 800);
    return () => clearTimeout(id);
  }, [en, bn]); // eslint-disable-line react-hooks/exhaustive-deps
  const custom = en !== entry.en || bn !== entry.bn;
  const label = entry.key.split(".").slice(1).join(" › ");
  return (
    <div className="border-b border-line py-4 last:border-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium">{label} <span className="ml-1 font-mono text-[10px] text-muted">{entry.key}</span></span>
        <span className="flex items-center gap-2 text-[11px] text-muted">
          {state === "saving" && <Loader2 size={12} className="animate-spin" />}{state === "saved" && <Check size={12} className="text-success" />}
          {custom && <button type="button" onClick={async () => { await resetContent(entry.key); first.current = true; setEn(entry.en); setBn(entry.bn); toast.success(t("resetDefault")); onSaved(); }} className="flex items-center gap-1 hover:text-ink"><RotateCcw size={11} />{t("resetDefault")}</button>}
        </span>
      </div>
      {entry.type === "image" ? <ImageField label="" value={en} onChange={(v) => { setEn(v); setBn(v); }} /> : (
        <div className="grid gap-2 md:grid-cols-2">
          {([["EN", en, setEn, "en"], ["বাংলা", bn, setBn, "bn"]] as const).map(([l, v, set, lang]) => (
            <div key={l}><span className="mb-1 block font-mono text-[10px] text-muted">{l}</span>
              {entry.type === "richtext" ? <RichArea value={v} onChange={set} lang={lang} /> : entry.type === "textarea" ? <textarea lang={lang} rows={3} value={v} onChange={(e) => set(e.target.value)} className={`${inputCls} h-auto py-2`} /> : <input lang={lang} value={v} onChange={(e) => set(e.target.value)} className={inputCls} />}
            </div>))}
        </div>)}
    </div>
  );
}

export function ContentEditor({ overrides, home: home0, nav: nav0, products, journal, testimonials }: { overrides: Overrides; home: HomeSettings; nav: NavSettings; products: { id: number; name: string; thumb: string; featured: boolean }[]; journal: Journal[]; testimonials: Testi[] }) {
  const { t } = useT();
  const sp = useSearchParams(); const router = useRouter();
  const [tab, setTab] = useState(sp.get("tab") || "content");
  const groups = useMemo(() => [...new Set(REGISTRY.map((r) => r.group))], []);
  const [group, setGroup] = useState("home");
  const [q, setQ] = useState("");
  const [lang, setLang] = useState<"en" | "bn">("en");
  const iframe = useRef<HTMLIFrameElement>(null);
  const reload = () => { try { iframe.current?.contentWindow?.location.reload(); } catch { /* cross-origin guard */ } };
  const fields = REGISTRY.filter((r) => (q ? `${r.key} ${r.en} ${r.bn}`.toLowerCase().includes(q.toLowerCase()) : r.group === group));
  const previewPath = `/${lang}${(GROUP_PREVIEW[group] || "/") === "/" ? "" : GROUP_PREVIEW[group]}`;
  const tabs: [string, string][] = [["content", t("content")], ["home", t("homeSections")], ["nav", t("navigation")], ["journal", t("journal")], ["reviews", t("reviews")]];
  return (
    <div>
      <PageHeader title={t("content")} sub={t("autosave")} />
      <div className="mb-5 flex flex-wrap gap-1 border-b border-line">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-ink font-medium" : "border-transparent text-muted"}`}>{l}</button>)}</div>
      {tab === "content" && (
        <div className="grid gap-5 xl:grid-cols-[200px_1fr_420px]">
          <aside className="space-y-1">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={`${inputCls} mb-2`} />
            {groups.map((g) => <button key={g} onClick={() => { setGroup(g); setQ(""); }} className={`flex w-full justify-between rounded-[3px] px-3 py-1.5 text-left text-sm ${group === g && !q ? "bg-ink text-bg" : "text-muted hover:bg-surface hover:text-ink"}`}>{GROUP_LABELS[g] || g}<span className="font-mono text-[10px] opacity-60">{REGISTRY.filter((r) => r.group === g).length}</span></button>)}
          </aside>
          <Card title={q ? `${t("search")}: ${q} (${fields.length})` : GROUP_LABELS[group]}>
            {fields.map((f) => <FieldRow key={f.key} entry={f} value={overrides[f.key]} onSaved={reload} />)}
            {!fields.length && <p className="py-8 text-center text-sm text-muted">{t("noResults")}</p>}
          </Card>
          <div className="xl:sticky xl:top-20 xl:self-start">
            <div className="mb-2 flex items-center justify-between"><span className="text-xs text-muted">{t("preview")} · <span className="font-mono">{previewPath}</span></span>
              <div className="flex items-center gap-1"><div className="flex rounded-[3px] border border-line p-0.5 text-[11px]">{(["en", "bn"] as const).map((l) => <button key={l} onClick={() => setLang(l)} className={`rounded-[2px] px-2 ${lang === l ? "bg-ink text-bg" : "text-muted"}`}>{l.toUpperCase()}</button>)}</div><button onClick={reload} className="rounded p-1 hover:bg-surface" aria-label="Reload"><RefreshCw size={13} /></button></div></div>
            <div className="h-[70vh] overflow-hidden rounded-[4px] border border-line bg-surface"><iframe ref={iframe} key={previewPath} src={previewPath} title="Live preview" className="h-[142.8%] w-[142.8%] origin-top-left scale-[0.7]" /></div>
          </div>
        </div>
      )}
      {tab === "home" && <HomeManager home={home0} products={products} onSaved={() => router.refresh()} />}
      {tab === "nav" && <NavEditor nav={nav0} />}
      {tab === "journal" && <JournalManager items={journal} />}
      {tab === "reviews" && <TestimonialManager items={testimonials} />}
    </div>
  );
}

function HomeManager({ home, products, onSaved }: { home: HomeSettings; products: { id: number; name: string; thumb: string; featured: boolean }[]; onSaved: () => void }) {
  const { t } = useT();
  const [sections, setSections] = useState(home.sections);
  const [rail, setRail] = useState<number[]>(home.railProductIds.length ? home.railProductIds : products.filter((p) => p.featured).map((p) => p.id).slice(0, 10));
  const [drag, setDrag] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const moveRail = (i: number, d: number) => { const a = [...rail]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setRail(a); };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={t("homeSections")}>
        <ul className="space-y-1.5">{sections.map((s, i) => (
          <li key={s.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => { e.preventDefault(); if (drag === null || drag === i) return; const a = [...sections]; const [m] = a.splice(drag, 1); a.splice(i, 0, m); setSections(a); setDrag(i); }} onDragEnd={() => setDrag(null)}
            className={`flex cursor-grab items-center gap-3 rounded-[3px] border bg-bg px-3 py-2.5 text-sm ${drag === i ? "border-ink opacity-60" : "border-line"} ${s.visible ? "" : "text-muted line-through"}`}>
            <GripVertical size={14} className="text-muted" /><span className="flex-1">{SECTION_LABEL[s.id] || s.id}</span>
            <button type="button" onClick={() => { const a = [...sections]; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; setSections(a); } }} aria-label="Up" className="p-1"><ArrowUp size={13} /></button>
            <button type="button" onClick={() => { const a = [...sections]; if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; setSections(a); } }} aria-label="Down" className="p-1"><ArrowDown size={13} /></button>
            <button type="button" onClick={() => setSections(sections.map((x, k) => (k === i ? { ...x, visible: !x.visible } : x)))} aria-label="Toggle visibility" className="p-1">{s.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
          </li>))}</ul>
      </Card>
      <Card title={t("railProducts")}>
        <ol className="mb-4 space-y-1.5">{rail.map((id, i) => { const p = products.find((x) => x.id === id); if (!p) return null; return (
          <li key={id} className="flex items-center gap-3 rounded-[3px] border border-line bg-bg px-2 py-1.5 text-sm"><span className="w-5 font-mono text-xs text-muted">{i + 1}</span><img src={p.thumb} alt="" className="h-9 w-8 object-contain" /><span className="flex-1 truncate">{p.name}</span>
            <button type="button" onClick={() => moveRail(i, -1)} className="p-1" aria-label="Up"><ArrowUp size={13} /></button><button type="button" onClick={() => moveRail(i, 1)} className="p-1" aria-label="Down"><ArrowDown size={13} /></button><button type="button" onClick={() => setRail(rail.filter((x) => x !== id))} className="p-1 text-sale" aria-label={t("delete")}><Trash2 size={13} /></button></li>); })}</ol>
        <select className={inputCls} value="" onChange={(e) => { const id = Number(e.target.value); if (id && rail.length < 10 && !rail.includes(id)) setRail([...rail, id]); }} disabled={rail.length >= 10}>
          <option value="">+ {t("add")} ({rail.length}/10)</option>{products.filter((p) => !rail.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </Card>
      <div className="lg:col-span-2"><button disabled={busy} className={btnAccent} onClick={async () => { setBusy(true); const r = await saveHome({ sections, railProductIds: rail }); setBusy(false); if (r.ok) { toast.success(t("saved")); onSaved(); } else toast.error(r.error); }}>{busy && <Loader2 size={14} className="animate-spin" />}{t("save")}</button></div>
    </div>
  );
}

function NavEditor({ nav: nav0 }: { nav: NavSettings }) {
  const { t } = useT();
  const [nav, setNav] = useState(nav0); const [busy, setBusy] = useState(false);
  const lists: [keyof NavSettings, string][] = [["header", t("headerLinks")], ["footerShop", t("footerShop")], ["footerHelp", t("footerHelp")]];
  const upd = (k: keyof NavSettings, fn: (a: NavLink[]) => NavLink[]) => setNav({ ...nav, [k]: fn(nav[k]) });
  return (
    <div className="space-y-6">
      {lists.map(([k, title]) => (
        <Card key={k} title={title}>
          <div className="space-y-2">{nav[k].map((l, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input value={l.labelEn} onChange={(e) => upd(k, (a) => a.map((x, j) => (j === i ? { ...x, labelEn: e.target.value } : x)))} placeholder={`${t("label")} (EN)`} className={`${inputCls} !w-40`} />
              <input value={l.labelBn} onChange={(e) => upd(k, (a) => a.map((x, j) => (j === i ? { ...x, labelBn: e.target.value } : x)))} placeholder={`${t("label")} (বাংলা)`} className={`${inputCls} !w-40`} lang="bn" />
              <input value={l.href} onChange={(e) => upd(k, (a) => a.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} placeholder="/shop" className={`${inputCls} !w-48 font-mono`} />
              <button type="button" onClick={() => upd(k, (a) => { const b = [...a]; if (i > 0) [b[i - 1], b[i]] = [b[i], b[i - 1]]; return b; })} className="p-1" aria-label="Up"><ArrowUp size={14} /></button>
              <button type="button" onClick={() => upd(k, (a) => { const b = [...a]; if (i < b.length - 1) [b[i + 1], b[i]] = [b[i], b[i + 1]]; return b; })} className="p-1" aria-label="Down"><ArrowDown size={14} /></button>
              <button type="button" onClick={() => upd(k, (a) => a.filter((_, j) => j !== i))} className="p-1 text-sale" aria-label={t("delete")}><Trash2 size={14} /></button>
            </div>))}</div>
          <button type="button" onClick={() => upd(k, (a) => [...a, { labelEn: "New link", labelBn: "", href: "/" }])} className={`${btnGhost} mt-3 !h-8 text-xs`}><Plus size={12} />{t("add")}</button>
        </Card>))}
      <p className="text-xs text-muted">{t("social")} → {t("settings")}</p>
      <button disabled={busy} className={btnAccent} onClick={async () => { setBusy(true); const r = await saveNav(nav); setBusy(false); r.ok ? toast.success(t("saved")) : toast.error(r.error); }}>{t("save")}</button>
    </div>
  );
}

function JournalManager({ items }: { items: Journal[] }) {
  const { t } = useT(); const router = useRouter(); const [edit, setEdit] = useState<Journal | null>(null); const [busy, setBusy] = useState(false);
  return (
    <div>
      <button className={`${btnAccent} mb-4`} onClick={() => setEdit({ slug: "", titleEn: "", titleBn: "", excerptEn: "", excerptBn: "", bodyEn: "<p></p>", bodyBn: "", cover: "/images/look-1.jpg" })}><Plus size={14} />{t("add")}</button>
      <div className="grid gap-4 md:grid-cols-3">{items.map((j) => <div key={j.id} className="overflow-hidden rounded-[4px] border border-line bg-surface"><img src={j.cover} alt="" className="aspect-[16/10] w-full object-cover" /><div className="p-4"><p className="font-semibold">{j.titleEn}</p><p className="text-xs text-muted">{j.titleBn}</p><div className="mt-3 flex gap-2"><button className={btnGhost} onClick={() => setEdit(j)}><Pencil size={13} />{t("edit")}</button><button className={`${btnGhost} text-sale`} onClick={async () => { if (await confirmDialog({ title: `${t("delete")}?`, danger: true })) { await deleteJournal(j.id!); toast.success(t("delete")); router.refresh(); } }}><Trash2 size={13} /></button></div></div></div>)}</div>
      {edit && <Modal title={edit.titleEn || t("journal")} busy={busy} onClose={() => setEdit(null)} onSave={async () => { setBusy(true); const r = await saveJournal(edit); setBusy(false); if (r.ok) { toast.success(t("saved")); setEdit(null); router.refresh(); } else toast.error(r.error); }}>
        <BiInput label={t("title")} en={edit.titleEn} bn={edit.titleBn} onChange={(en, bn) => setEdit({ ...edit, titleEn: en, titleBn: bn })} />
        <Field label={t("slug")}><input value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} className={`${inputCls} font-mono`} placeholder="auto" /></Field>
        <BiInput label={t("excerpt")} en={edit.excerptEn} bn={edit.excerptBn} onChange={(en, bn) => setEdit({ ...edit, excerptEn: en, excerptBn: bn })} multiline rows={2} />
        <BiInput label={t("body")} en={edit.bodyEn} bn={edit.bodyBn} onChange={(en, bn) => setEdit({ ...edit, bodyEn: en, bodyBn: bn })} multiline rows={10} html />
        <ImageField label={t("cover")} value={edit.cover} onChange={(v) => setEdit({ ...edit, cover: v })} />
      </Modal>}
    </div>
  );
}

function TestimonialManager({ items }: { items: Testi[] }) {
  const { t } = useT(); const router = useRouter(); const [edit, setEdit] = useState<Testi | null>(null); const [busy, setBusy] = useState(false);
  return (
    <div>
      <button className={`${btnAccent} mb-4`} onClick={() => setEdit({ nameEn: "", nameBn: "", quoteEn: "", quoteBn: "", location: "", rating: 5 })}><Plus size={14} />{t("add")}</button>
      <div className="grid gap-3 md:grid-cols-2">{items.map((x) => <div key={x.id} className="rounded-[4px] border border-line bg-surface p-4"><p className="text-sm">“{x.quoteEn}”</p><p className="mt-2 text-xs text-muted">{x.nameEn} · {x.location} · {"★".repeat(x.rating)}</p><div className="mt-3 flex gap-2"><button className={btnGhost} onClick={() => setEdit(x)}><Pencil size={13} />{t("edit")}</button><button className={`${btnGhost} text-sale`} onClick={async () => { if (await confirmDialog({ title: `${t("delete")}?`, danger: true })) { await deleteTestimonial(x.id!); router.refresh(); } }}><Trash2 size={13} /></button></div></div>)}</div>
      {edit && <Modal title={t("reviews")} busy={busy} onClose={() => setEdit(null)} onSave={async () => { setBusy(true); const r = await saveTestimonial(edit); setBusy(false); if (r.ok) { toast.success(t("saved")); setEdit(null); router.refresh(); } else toast.error(r.error); }}>
        <BiInput label={t("name")} en={edit.nameEn} bn={edit.nameBn} onChange={(en, bn) => setEdit({ ...edit, nameEn: en, nameBn: bn })} />
        <BiInput label={t("quote")} en={edit.quoteEn} bn={edit.quoteBn} onChange={(en, bn) => setEdit({ ...edit, quoteEn: en, quoteBn: bn })} multiline />
        <div className="grid grid-cols-2 gap-3"><Field label={t("location")}><input value={edit.location} onChange={(e) => setEdit({ ...edit, location: e.target.value })} className={inputCls} /></Field><Field label="Rating"><input type="number" min={1} max={5} value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: Number(e.target.value) })} className={inputCls} /></Field></div>
      </Modal>}
    </div>
  );
}
