"use client";
/** Shop filters (URL-synced), sort, search, skeleton during transitions, load more. */
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import type { ProductCard as P } from "@/lib/data";
import { ProductCard } from "./ProductCard";
import { useSite } from "./SiteProvider";

type Facets = { categories: { slug: string; name: string }[]; sizes: string[]; colors: { name: string; hex: string }[]; maxPrice: number };
export function ShopClient({ products, facets }: { products: P[]; facets: Facets }) {
  const { c, price } = useSite();
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(8);
  const [q, setQ] = useState(sp.get("q") || "");
  const [maxP, setMaxP] = useState(Number(sp.get("max")) || facets.maxPrice);
  useEffect(() => setLimit(8), [sp]);
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp.toString());
    if (v === null || v === "") n.delete(k); else n.set(k, v);
    start(() => router.replace(`${pathname}?${n.toString()}`, { scroll: false }));
  };
  const toggleList = (k: string, v: string) => { const cur = (sp.get(k) || "").split(",").filter(Boolean); set(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(",")); };
  const has = (k: string, v: string) => (sp.get(k) || "").split(",").includes(v);
  const active = ["category", "size", "color", "sale", "stock", "max", "q"].some((k) => sp.get(k));

  const filters = (
    <div className="space-y-8">
      <div><p className="label mb-3 text-muted">{c("shop.category")}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => set("category", null)} className={`label border px-3 py-2 ${!sp.get("category") ? "border-ink bg-ink text-bg" : "border-line"}`}>{c("shop.all")}</button>
          {facets.categories.map((x) => <button key={x.slug} onClick={() => set("category", sp.get("category") === x.slug ? null : x.slug)} className={`label border px-3 py-2 ${sp.get("category") === x.slug ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>{x.name}</button>)}
        </div></div>
      <div><p className="label mb-3 text-muted">{c("common.size")}</p>
        <div className="flex flex-wrap gap-2">{facets.sizes.map((s) => <button key={s} onClick={() => toggleList("size", s)} className={`h-10 min-w-12 border px-3 font-mono text-xs ${has("size", s) ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>{s}</button>)}</div></div>
      <div><p className="label mb-3 text-muted">{c("common.color")}</p>
        <div className="flex flex-wrap gap-2">{facets.colors.map((col) => { const h = col.hex.replace("#", ""); return <button key={h} title={col.name} aria-label={col.name} onClick={() => toggleList("color", h)} className={`h-8 w-8 rounded-full border-2 ${has("color", h) ? "border-ink ring-2 ring-ink ring-offset-2 ring-offset-bg" : "border-line"}`} style={{ background: col.hex }} />; })}</div></div>
      <div><div className="mb-3 flex justify-between"><p className="label text-muted">{c("shop.price")}</p><span className="font-mono text-xs">{price(maxP)}</span></div>
        <input type="range" min={500} max={facets.maxPrice} step={100} value={maxP} onChange={(e) => setMaxP(Number(e.target.value))} onPointerUp={() => set("max", maxP >= facets.maxPrice ? null : String(maxP))} onKeyUp={() => set("max", String(maxP))} className="w-full accent-[var(--text)]" aria-label={c("shop.price")} /></div>
      <div className="space-y-3">
        {[["sale", c("shop.onSale")], ["stock", c("shop.inStock")]].map(([k, l]) => (
          <label key={k} className="flex cursor-pointer items-center justify-between"><span className="text-sm">{l}</span>
            <button role="switch" aria-checked={sp.get(k) === "1"} onClick={() => set(k, sp.get(k) === "1" ? null : "1")} className={`relative h-6 w-11 rounded-full transition ${sp.get(k) === "1" ? "bg-accent" : "bg-line"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-ink transition-all ${sp.get(k) === "1" ? "left-6" : "left-1"}`} /></button>
          </label>))}
      </div>
      {active && <button onClick={() => { setQ(""); setMaxP(facets.maxPrice); start(() => router.replace(pathname, { scroll: false })); }} className="label underline">{c("shop.clear")}</button>}
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block"><div className="sticky top-28">{filters}</div></aside>
      <div>
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <form className="w-full min-w-0 sm:w-auto sm:flex-1" onSubmit={(e) => { e.preventDefault(); set("q", q); }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={c("header.searchPlaceholder")} className="input" aria-label={c("header.search")} /></form>
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <button onClick={() => setOpen(true)} className="btn btn-ghost flex-1 sm:flex-none lg:hidden"><SlidersHorizontal size={14} />{c("shop.filters")}</button>
            <select value={sp.get("sort") || "newest"} onChange={(e) => set("sort", e.target.value)} className="input !w-auto flex-1 sm:flex-none" aria-label={c("shop.sort")}>
              {["newest", "priceAsc", "priceDesc", "discount"].map((s) => <option key={s} value={s}>{c(`shop.sort.${s}`)}</option>)}
            </select>
          </div>
        </div>
        <p className="label mb-6 text-muted">{products.length} {c("shop.results")}</p>
        {pending ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i}><div className="aspect-[4/5] animate-pulse bg-line/60" /><div className="mt-3 h-3 w-2/3 animate-pulse bg-line/60" /><div className="mt-2 h-3 w-1/3 animate-pulse bg-line/60" /></div>)}</div>
        ) : products.length === 0 ? <p className="py-24 text-center text-muted">{c("shop.empty")}</p> : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">{products.slice(0, limit).map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}</div>
        )}
        {!pending && limit < products.length && <div className="mt-16 text-center"><button onClick={() => setLimit(limit + 8)} className="btn btn-ghost">{c("shop.loadMore")}</button></div>}
      </div>
      <AnimatePresence>
        {open && (<>
          <motion.div className="fixed inset-0 z-[80] bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.div className="fixed inset-x-0 bottom-0 z-[81] max-h-[85vh] overflow-y-auto bg-bg p-6" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.5, ease: [0.7, 0, 0.2, 1] }} data-lenis-prevent>
            <div className="mb-6 flex items-center justify-between"><p className="font-display text-2xl font-bold">{c("shop.filters")}</p><button onClick={() => setOpen(false)} aria-label={c("header.close")}><X /></button></div>
            {filters}
          </motion.div></>)}
      </AnimatePresence>
    </div>
  );
}
