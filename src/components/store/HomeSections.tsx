"use client";
/** Client-side home sections: scroller, category tiles, GSAP parallax lookbook teaser, testimonials slider, gallery. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Star } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { ProductCard as P } from "@/lib/data";
import { ProductCard } from "./ProductCard";
import { useSite } from "./SiteProvider";
import { Magnetic, SplitWords, Reveal } from "./Motion";

export function SectionHead({ eyebrow, title, link }: { eyebrow?: string; title: string; link?: string }) {
  const { c, href } = useSite();
  return (
    <div className="mb-10 flex items-end justify-between gap-4 border-b border-line pb-6 md:gap-6">
      <div className="min-w-0">{eyebrow && <p className="label mb-3 text-muted">{eyebrow}</p>}<SplitWords text={title} className="h-2" /></div>
      {link && <Link href={href(link)} className="label group flex shrink-0 items-center gap-2 text-[10px] md:text-xs">{c("common.viewAll")}<ArrowUpRight size={14} className="transition group-hover:rotate-45" /></Link>}
    </div>
  );
}

export function Scroller({ products }: { products: P[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 md:-mx-8 md:gap-6 md:px-8" data-cursor="drag">
        {products.map((p) => <div key={p.id} className="w-[70vw] shrink-0 snap-start sm:w-[42vw] md:w-[27vw] lg:w-[22vw]"><ProductCard p={p} /></div>)}
      </div>
      <div className="mt-6 hidden justify-end gap-2 md:flex">
        <button onClick={() => by(-1)} aria-label="Previous" className="flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-ink"><ArrowLeft size={16} /></button>
        <button onClick={() => by(1)} aria-label="Next" className="flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-ink"><ArrowRight size={16} /></button>
      </div>
    </div>
  );
}

export function CategoryTiles({ cats }: { cats: { slug: string; name: string; image: string }[] }) {
  const { href } = useSite();
  const [hover, setHover] = useState<string | null>(null);
  return (
    <ul className="border-t border-line" onMouseLeave={() => setHover(null)}>
      {cats.map((cat, i) => (
        <li key={cat.slug} className="relative border-b border-line" onMouseEnter={() => setHover(cat.slug)}>
          <Link href={href(`/shop?category=${cat.slug}`)} data-cursor="view" className={`group relative z-10 flex items-center justify-between gap-3 py-5 transition-colors duration-500 md:py-7 ${hover && hover !== cat.slug ? "text-muted/45" : ""}`}>
            <span className="flex min-w-0 items-baseline gap-3 md:gap-8"><span className="label shrink-0 text-muted">0{i + 1}</span><span className="min-w-0 break-words font-display text-[clamp(1.6rem,5.2vw,4.5rem)] font-bold leading-[1.05] tracking-tight transition-transform duration-500 group-hover:translate-x-2 md:group-hover:translate-x-4">{cat.name}</span></span>
            <ArrowUpRight className="shrink-0 transition duration-500 group-hover:rotate-45" />
          </Link>
          <AnimatePresence>
            {hover === cat.slug && (
              <motion.div key={cat.slug} aria-hidden
                className="pointer-events-none absolute right-[7%] top-1/2 z-20 hidden md:block"
                initial={{ opacity: 0, y: "-38%", scale: 0.92, rotate: -5 }}
                animate={{ opacity: 1, y: "-50%", scale: 1, rotate: -2.5 }}
                exit={{ opacity: 0, y: "-60%", scale: 0.96, rotate: 2 }}
                transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
                <div className="w-36 overflow-hidden border border-line bg-surface p-2.5 shadow-[0_28px_60px_-24px_rgba(0,0,0,.45)]" style={{ borderRadius: "var(--radius-card)" }}>
                  <div className="overflow-hidden bg-bg/50 p-1" style={{ borderRadius: "calc(var(--radius-card) - 3px)" }}>
                    <img src={cat.image} alt="" className="aspect-[3/4] w-full object-contain garment-shadow" />
                  </div>
                  <p className="label mt-2 text-center !text-[9px] text-muted">{cat.name}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </li>
      ))}
    </ul>
  );
}

export function LookbookTeaser({ images, eyebrow, title, body, cta }: { images: string[]; eyebrow: string; title: string; body: string; cta: string }) {
  const { href, motionOK } = useSite();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!motionOK || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-speed]").forEach((el) => {
        const img = el.querySelector("img");
        if (!img) return;
        gsap.fromTo(img, { yPercent: 0 }, { yPercent: -Number(el.dataset.speed) * 6, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
      });
    }, root);
    return () => ctx.revert();
  }, [motionOK]);
  return (
    <div ref={root} className="relative grid gap-6 md:grid-cols-12 md:gap-8">
      <div className="md:col-span-5 md:pt-24">
        <p className="label text-muted">{eyebrow}</p>
        <SplitWords text={title} className="h-1 mt-4" />
        <p className="mt-6 max-w-md text-muted">{body}</p>
        <Magnetic className="mt-8"><Link href={href("/lookbook")} className="btn btn-accent">{cta} <ArrowUpRight size={14} /></Link></Magnetic>
      </div>
      <div className="relative grid grid-cols-2 gap-4 self-start md:col-span-7 md:gap-6">
        <div data-speed="1" className="relative aspect-[3/4] overflow-hidden md:mt-12"><img src={images[0]} alt="Lookbook" loading="lazy" className="absolute inset-0 h-[115%] w-full object-cover" /></div>
        <div data-speed="1.8" className="relative aspect-[3/4] overflow-hidden md:mt-28"><img src={images[1]} alt="Lookbook" loading="lazy" className="absolute inset-0 h-[115%] w-full object-cover" /></div>
        <div data-speed="1.3" className="relative col-span-2 mx-auto aspect-[4/3] w-2/3 overflow-hidden md:w-1/2"><img src={images[2]} alt="Lookbook" loading="lazy" className="absolute inset-0 h-[115%] w-full object-cover" /></div>
      </div>
    </div>
  );
}

export function Testimonials({ items }: { items: { id: number; name: string; quote: string; location: string; rating: number }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000); return () => clearInterval(t); }, [items.length]);
  if (!items.length) return null;
  const t = items[i];
  return (
    <div className="mx-auto max-w-4xl text-center">
      <div className="flex justify-center gap-1 text-ink">{Array.from({ length: t.rating }).map((_, k) => <Star key={k} size={14} fill="currentColor" />)}</div>
      <AnimatePresence mode="wait">
        <motion.blockquote key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }} className="mt-6">
          <p className="font-display text-2xl font-semibold leading-snug tracking-tight md:text-4xl">“{t.quote}”</p>
          <footer className="label mt-6 text-muted">{t.name} — {t.location}</footer>
        </motion.blockquote>
      </AnimatePresence>
      <div className="mt-8 flex items-center justify-center gap-3">
        <button aria-label="Previous review" onClick={() => setI((i - 1 + items.length) % items.length)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:border-ink"><ArrowLeft size={14} /></button>
        {items.map((x, k) => <button key={x.id} aria-label={`Review ${k + 1}`} onClick={() => setI(k)} className={`h-1 transition-all ${k === i ? "w-8 bg-ink" : "w-3 bg-line"}`} />)}
        <button aria-label="Next review" onClick={() => setI((i + 1) % items.length)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:border-ink"><ArrowRight size={14} /></button>
      </div>
    </div>
  );
}

export function Gallery({ images }: { images: string[] }) {
  const all = [...images, ...images];
  return (
    <div className="overflow-hidden">
      <div className="marquee gap-4" style={{ ["--dur" as string]: "50s" }}>
        {all.map((src, i) => (
          <div key={i} className="group relative mr-4 h-64 w-52 shrink-0 overflow-hidden bg-surface md:h-80 md:w-64">
            <img src={src} alt="" loading="lazy" className={`h-full w-full transition duration-700 group-hover:scale-110 ${src.includes("/garment/") ? "object-contain p-8" : "object-cover"}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
export { Reveal };
