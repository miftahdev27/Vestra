"use client";
/** Product page interactive part: hanger display with Front/Back flip, blurred neighbours, options, add to cart. */
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, Ruler, X } from "lucide-react";
import { toast } from "sonner";
import type { ProductDetail, ProductCard as PC } from "@/lib/data";
import { useCart } from "@/store/cart";
import { useSite } from "./SiteProvider";
import { HangingGarment, Price } from "./ProductCard";
import { QtyControl } from "./CartDrawer";
import { Magnetic } from "./Motion";

export function Accordion({ items }: { items: { title: string; body: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="border-t border-line">
      {items.map((it, i) => (
        <div key={i} className="border-b border-line">
          <button className="flex w-full items-center justify-between py-4 text-left" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <span className="label">{it.title}</span><ChevronDown size={16} className={`transition ${open === i ? "rotate-180" : ""}`} />
          </button>
          <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden"><p className="pb-5 text-sm leading-relaxed text-muted">{it.body}</p></motion.div>}</AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function ProductView({ p, prev, next }: { p: ProductDetail; prev: PC | null; next: PC | null }) {
  const { c, href, motionOK, theme } = useSite();
  const add = useCart((s) => s.add);
  const [side, setSide] = useState<"front" | "back">("front");
  const [color, setColor] = useState(0);
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 && p.sizes[0].stock > 0 ? p.sizes[0].size : null);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const stock = p.sizes.find((s) => s.size === size)?.stock || 0;
  // Picking a colour must change the garment, not just the label. Programmatic renders are
  // /garment/{type}-{hex}-{side}.svg, so the selected colour's hex can be swapped in place;
  // real photographed images don't match that pattern and are left untouched.
  const hex = (p.colors[color]?.hex || "").replace("#", "").toLowerCase();
  const tint = (url: string) => (hex ? url.replace(/^(\/garment\/[a-z]+-)([0-9a-fA-F]{6})(-(?:front|back)\.svg)$/, `$1${hex}$3`) : url);
  const base = color > 0 && p.gallery[color - 1] ? p.gallery[color - 1] : p.hanger;
  const frontImg = tint(base);
  const backImg = tint(p.back);
  // Every image uploaded in Admin → Products (front, back, hanger and the extra gallery shots) has to be
  // reachable here, otherwise a photo added to an existing product would never appear on the site.
  const shots = [...new Set([tint(p.front), frontImg, backImg, ...p.gallery.map(tint)])].filter(Boolean);
  const [shot, setShot] = useState<string | null>(null);
  const shown = shot && shots.includes(shot) ? shot : side === "front" ? frontImg : backImg;
  const doAdd = () => {
    if (!size) return;
    add({ productId: p.id, slug: p.slug, name: p.name, image: p.front, size, color: p.colors[color]?.name || "", price: p.price, max: stock }, qty);
    toast.success(`${p.name} · ${size}`, { description: c("common.added") });
  };
  const neighbour = (n: PC | null, dir: "l" | "r") => n && (
    <Link href={href(`/product/${n.slug}`)} className={`group absolute top-1/2 hidden w-[22%] -translate-y-1/2 md:block ${dir === "l" ? "left-0" : "right-0"}`} aria-label={`${dir === "l" ? c("product.prev") : c("product.next")}: ${n.name}`} data-cursor="view">
      <div className="opacity-40 blur-[5px] transition duration-500 group-hover:opacity-80 group-hover:blur-[1px]"><HangingGarment><img src={n.hanger} alt="" /></HangingGarment></div>
      <span className={`absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg transition group-hover:border-ink ${dir === "l" ? "left-2" : "right-2"}`}>{dir === "l" ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</span>
    </Link>
  );
  const addBtn = (cls = "") => (
    <button onClick={doAdd} disabled={!size || p.totalStock <= 0} className={`btn btn-accent w-full ${cls}`} data-cursor="add">
      {p.totalStock <= 0 ? c("common.soldOut") : size ? c("common.addToCart") : c("common.selectSize")}
    </button>
  );
  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      {/* Display */}
      <div className="relative">
        <div className="relative flex flex-col items-center justify-center overflow-hidden bg-surface px-4 pb-24 pt-12 md:min-h-[78vh]" style={{ borderRadius: "var(--radius-card)" }}>
          {neighbour(prev, "l")}{neighbour(next, "r")}
          <div className={`relative z-10 w-[76%] max-w-[440px] md:w-[52%] ${theme.sway && motionOK ? "sway" : ""}`} style={{ perspective: 1200 }}>
            <HangingGarment>
              {/* Keyed on side + colour so the garment re-mounts with the right image. No AnimatePresence:
                  with mode="wait" the outgoing image could stay mounted and the new colour never appeared. */}
              <motion.img key={`${side}-${color}-${shown}`} src={shown} alt={`${p.name} — ${side === "front" ? c("product.front") : c("product.back")}`}
                className="garment-shadow" initial={motionOK ? { rotateY: -90, opacity: 0.4 } : false} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.35, ease: "easeInOut" }} />
            </HangingGarment>
          </div>
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 rounded-full border border-line bg-bg p-1" role="tablist">
            {(["front", "back"] as const).map((s) => <button key={s} role="tab" aria-selected={side === s} onClick={() => { setSide(s); setShot(null); }} className={`label rounded-full px-5 py-2 transition ${side === s ? "bg-ink text-bg" : "text-muted"}`}>{c(`product.${s}`)}</button>)}
          </div>
        </div>
        {shots.length > 1 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{shots.map((src) => (
            <button key={src} type="button" onClick={() => setShot(src)} aria-pressed={shown === src} className={`h-16 w-14 shrink-0 overflow-hidden rounded-[2px] border bg-surface p-1 transition ${shown === src ? "border-ink" : "border-line hover:border-ink"}`}>
              <img src={src} alt="" className="h-full w-full object-contain" />
            </button>))}</div>
        )}
        <div className="mt-4 flex justify-between md:hidden">
          {prev ? <Link href={href(`/product/${prev.slug}`)} className="label flex items-center gap-2"><ArrowLeft size={14} />{c("product.prev")}</Link> : <span />}
          {next && <Link href={href(`/product/${next.slug}`)} className="label flex items-center gap-2">{c("product.next")}<ArrowRight size={14} /></Link>}
        </div>
      </div>
      {/* Info */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="label text-muted">{p.categoryName} · {p.sku}</p>
        <h1 className="h-2 mt-3">{p.name}</h1>
        <div className="mt-5"><Price price={p.price} old={p.oldPrice} big /></div>
        <p className="mt-5 leading-relaxed text-muted">{p.short}</p>
        {p.colors.length > 0 && <div className="mt-8"><p className="label mb-3">{c("common.color")}: <span className="text-muted">{p.colors[color]?.name}</span></p>
          <div className="flex gap-2">{p.colors.map((col, i) => <button key={i} aria-label={col.name} title={col.name} onClick={() => { setColor(i); setShot(null); }} className={`h-9 w-9 rounded-full border-2 transition ${color === i ? "border-ink ring-2 ring-ink ring-offset-2 ring-offset-bg" : "border-line"}`} style={{ background: col.hex }} />)}</div></div>}
        <div className="mt-8"><div className="mb-3 flex items-center justify-between"><p className="label">{c("common.size")}</p><button onClick={() => setGuide(true)} className="label flex items-center gap-1 text-muted underline hover:text-ink"><Ruler size={12} />{c("product.sizeGuide")}</button></div>
          <div className="grid grid-cols-5 gap-2">{p.sizes.map((s) => <button key={s.size} disabled={s.stock <= 0} onClick={() => { setSize(s.size); setQty(1); }} aria-pressed={size === s.size}
            className={`relative h-12 border font-mono text-sm transition ${p.sizes.length === 1 ? "col-span-5" : ""} ${size === s.size ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"} disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:opacity-40`}>{s.size}</button>)}</div>
          {size && stock > 0 && stock <= 5 && <p className="label mt-3 text-sale">{c("product.left")} ({stock})</p>}
        </div>
        <div className="mt-6 flex items-center gap-3"><QtyControl value={qty} max={Math.max(1, stock)} onChange={setQty} /><Magnetic className="flex-1" strength={0.15}>{addBtn("hidden md:flex")}</Magnetic></div>
        <div className="mt-6 md:hidden">{addBtn()}</div>
        <div className="mt-10"><Accordion items={[{ title: c("product.details"), body: p.desc }, { title: c("product.care"), body: p.care }, { title: c("product.delivery"), body: c("product.deliveryText") }]} /></div>
      </div>
      {/* Sticky mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-bg/95 p-3 backdrop-blur md:hidden">
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p.name}</p><Price price={p.price} old={p.oldPrice} /></div>
        <div className="w-1/2">{addBtn("!h-11")}</div>
      </div>
      <AnimatePresence>{guide && (
        <motion.div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGuide(false)}>
          <motion.div role="dialog" aria-label={c("product.sizeGuide")} className="w-full max-w-lg bg-bg p-6 md:p-8" initial={{ y: 30 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between"><h2 className="font-display text-2xl font-bold">{c("product.sizeGuide")}</h2><button onClick={() => setGuide(false)} aria-label={c("header.close")}><X /></button></div>
            <table className="w-full font-mono text-sm"><thead><tr className="border-b border-line text-left text-muted"><th className="py-2">{c("common.size")}</th><th>{c("product.chest")}</th><th>{c("product.length")}</th><th>{c("product.stock")}</th></tr></thead>
              <tbody>{p.sizes.map((s, i) => <tr key={s.size} className="border-b border-line"><td className="py-2">{s.size}</td><td>{40 + i * 2}</td><td>{27 + i}</td><td className={s.stock <= 0 ? "text-sale" : s.stock <= 5 ? "text-sale/80" : "text-success"}>{s.stock <= 0 ? c("common.soldOut") : s.stock}</td></tr>)}</tbody></table>
          </motion.div>
        </motion.div>)}</AnimatePresence>
    </div>
  );
}
