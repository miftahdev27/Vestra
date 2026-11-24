"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { ProductCard as P } from "@/lib/data";
import { discountPct } from "@/lib/format";
import { useCart } from "@/store/cart";
import { useSite } from "./SiteProvider";

export function Price({ price, old, big }: { price: number; old?: number | null; big?: boolean }) {
  const { price: f } = useSite();
  const pct = discountPct(price, old);
  return (
    <span className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono ${big ? "text-2xl" : "text-sm"}`}>
      <span className="whitespace-nowrap font-semibold">{f(price)}</span>
      {pct > 0 && <><s className={`whitespace-nowrap text-muted ${big ? "text-base" : "text-xs"}`}>{f(old!)}</s><span className={`shrink-0 whitespace-nowrap bg-sale px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-white ${big ? "text-xs" : ""}`}>-{pct}%</span></>}
    </span>
  );
}

/**
 * Hanger geometry, in viewBox units. The rail wire rests inside the hook's eye at `HOOK_Y`;
 * the underside of the wooden bar sits at `BAR_Y`, which is where a garment's shoulders begin.
 */
const HANGER_W = 160;
const HANGER_H = 60;
/** Inside top of the hook's eye — the wire sits here, so the hanger really hangs from it. */
const HOOK_Y = 8.9;
const BAR_Y = 54.5;
/** Wooden bar arms: from the centre hub out to each rounded tip, sloping gently downwards. */
const BAR_LEFT = "M80 46.5Q43 48.5 7 53.6";
const BAR_RIGHT = "M80 46.5Q117 48.5 153 53.6";
/** Metal hook: vertical stem, eye curled over the rail, tip flicking back inwards. */
const HOOK = "M80 43V16A8 8 0 1 0 64 16C64 19.4 65.1 22.1 67.3 22.8";
/** Hanger width as a fraction of the garment block width (keep in sync with the class below). */
export const HANGER_WIDTH = 0.94;
export const HANGER_ASPECT = HANGER_H / HANGER_W;
export const HANGER_HOOK = HOOK_Y / HANGER_H;
/**
 * Space above the garment image before its shoulders — the bar bottom, minus the transparent
 * top margin every garment render carries (garment top sits 40/480 of a 4:5 image).
 */
export const HANGER_PAD = HANGER_WIDTH * (BAR_Y / HANGER_W) - (40 / 480) * 1.2;

export function Hanger({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${HANGER_W} ${HANGER_H}`} className={className} aria-hidden fill="none">
      {/* wooden bar — shaded underside, body, top-light, rounded tips, centre boss */}
      <g strokeLinecap="round">
        <path d={BAR_LEFT} stroke="#1a1208" strokeWidth="6.2" opacity=".16" transform="translate(0 1.4)" />
        <path d={BAR_LEFT} stroke="#8a6034" strokeWidth="5.4" />
        <path d={BAR_RIGHT} stroke="#8a6034" strokeWidth="5.4" />
        <path d={BAR_LEFT} stroke="#c1955e" strokeWidth="3.6" />
        <path d={BAR_RIGHT} stroke="#c1955e" strokeWidth="3.6" />
        <path d={BAR_LEFT} stroke="#f4e2c6" strokeWidth="1.1" opacity=".6" transform="translate(0 -1.5)" />
        <path d={BAR_RIGHT} stroke="#f4e2c6" strokeWidth="1.1" opacity=".6" transform="translate(0 -1.5)" />
      </g>
      {/* metal swivel carrying the hook */}
      <path d="M80 33V45" stroke="#6f6d68" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M78.9 33.2V44" stroke="#e6e3dc" strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
      {/* hook: shadow pass, steel, then a thin highlight so it reads as real metal */}
      <path d={HOOK} stroke="#2b2a27" strokeWidth="2.5" strokeLinecap="round" opacity=".18" transform="translate(0.3 0.7)" />
      <path d={HOOK} stroke="#9a9891" strokeWidth="1.9" strokeLinecap="round" />
      <path d={HOOK} stroke="#fbf9f4" strokeWidth="0.7" strokeLinecap="round" opacity=".9" transform="translate(-0.35 -0.45)" />
    </svg>
  );
}

/**
 * Garment hanging from its hanger. The top `HANGER_PAD` of the block holds the hook and bar,
 * the garment's shoulders start right below the bar. Parents that draw a wire must place it
 * exactly `width * HANGER_WIDTH * HANGER_ASPECT * HANGER_HOOK` below this block's top.
 */
export function HangingGarment({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={`garment-stage relative block w-full ${className || ""}`} style={{ paddingTop: `${HANGER_PAD * 100}%` }}>
      <Hanger className="pointer-events-none absolute left-1/2 top-0 z-10 w-[94%] -translate-x-1/2" />
      <span className="relative z-20 block [&>img]:block [&>img]:w-full">{children}</span>
    </span>
  );
}

export function ProductCard({ p, priority }: { p: P; priority?: boolean }) {
  const { c, href, motionOK } = useSite();
  const add = useCart((s) => s.add);
  const [picker, setPicker] = useState(false);
  const pct = discountPct(p.price, p.oldPrice);
  const soldOut = p.totalStock <= 0;
  const quick = (size: string, max: number) => {
    add({ productId: p.id, slug: p.slug, name: p.name, image: p.front, size, color: p.colors[0]?.name || "", price: p.price, max });
    toast.success(`${p.name} · ${size}`, { description: c("common.added") });
    setPicker(false);
  };
  return (
    <motion.article className="group relative" initial={motionOK ? { opacity: 0, y: 30 } : false} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.7 }}>
      <div className="relative aspect-[4/5] overflow-hidden bg-surface" style={{ borderRadius: "var(--radius-card)" }} onMouseLeave={() => setPicker(false)}>
        <Link href={href(`/product/${p.slug}`)} data-cursor="view" aria-label={p.name} className="absolute inset-0">
          <img src={p.front} alt={p.name} loading={priority ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-contain p-[10%] transition duration-700 ease-out group-hover:scale-105 group-hover:opacity-0" />
          <img src={p.back} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-105 object-contain p-[10%] opacity-0 transition duration-700 ease-out group-hover:scale-100 group-hover:opacity-100" />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          {pct > 0 && <span className="label bg-sale px-2 py-1 !text-[10px] text-white">-{pct}%</span>}
          {p.isNew && <span className="label bg-accent px-2 py-1 !text-[10px] text-accent-ink">{c("common.new")}</span>}
          {soldOut && <span className="label bg-ink px-2 py-1 !text-[10px] text-bg">{c("common.soldOut")}</span>}
        </div>
        {!soldOut && (
          <div className="absolute inset-x-3 bottom-3">
            <AnimatePresence mode="wait">
              {picker ? (
                <motion.div key="s" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="flex flex-wrap gap-1 bg-bg/95 p-2 backdrop-blur">
                  {p.sizes.map((s) => <button key={s.size} disabled={s.stock <= 0} onClick={() => quick(s.size, s.stock)} data-cursor="add" className="h-8 min-w-9 flex-1 border border-line px-2 font-mono text-xs hover:bg-ink hover:text-bg disabled:line-through disabled:opacity-30">{s.size}</button>)}
                </motion.div>
              ) : (
                <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <button onClick={() => setPicker(true)} data-cursor="add"
                    className="label flex h-9 w-full items-center justify-center gap-2 bg-bg/90 backdrop-blur transition md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
                    <Plus size={12} /> {c("common.quickAdd")}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="mt-3 min-w-0">
        <h3 className="truncate text-sm font-medium"><Link href={href(`/product/${p.slug}`)}>{p.name}</Link></h3>
        <p className="label mt-1 truncate !text-[10px] text-muted">{p.categoryName}{p.colors.length > 1 && ` · ${p.colors.length} ${c("common.color").toLowerCase()}`}</p>
        <div className="mt-2"><Price price={p.price} old={p.oldPrice} /></div>
      </div>
    </motion.article>
  );
}
