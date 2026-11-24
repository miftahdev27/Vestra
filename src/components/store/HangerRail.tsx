"use client";
/**
 * HERO CLOTHING RAIL.
 * One thin wire sags across the section; every garment hangs from its own hanger on that wire.
 * Each item measures itself and is offset down the curve, so the hook always meets the wire
 * at its own x position — no straight rod, no drifting hooks.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ProductCard } from "@/lib/data";
import { useSite } from "./SiteProvider";
import { HANGER_ASPECT, HANGER_HOOK, HangingGarment, Price } from "./ProductCard";

type Geo = { width: number; pad: number; sag: number; offsets: number[] };

export function HangerRail({ products }: { products: ProductCard[] }) {
  const { href, theme, motionOK, c } = useSite();
  const router = useRouter();
  const listRef = useRef<HTMLUListElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [geo, setGeo] = useState<Geo | null>(null);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => {
      const items = Array.from(el.querySelectorAll<HTMLElement>("[data-rail-item]"));
      if (!items.length) return;
      const width = el.scrollWidth || el.clientWidth;
      const sag = Math.max(8, Math.min(40, width * 0.024));
      const hanger = items[0].querySelector<SVGSVGElement>("svg");
      const hook = (hanger?.getBoundingClientRect().width || items[0].offsetWidth) * HANGER_ASPECT * HANGER_HOOK;
      const offsets = items.map((it) => {
        const t = Math.min(1, Math.max(0, (it.offsetLeft + it.offsetWidth / 2) / width));
        return sag * 4 * t * (1 - t) - hook;
      });
      setGeo({ width, pad: Math.round(hook) + 4, sag, offsets });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [products.length]);

  const go = (p: ProductCard) => {
    if (!motionOK) return router.push(href(`/product/${p.slug}`));
    setLeaving(p.id);
    router.prefetch(href(`/product/${p.slug}`));
    setTimeout(() => router.push(href(`/product/${p.slug}`)), 520);
  };

  const wire = geo
    ? `M0 ${geo.pad} Q ${geo.width / 2} ${geo.pad + geo.sag * 2} ${geo.width} ${geo.pad}`
    : "";

  return (
    <div className="relative">
      <ul
        ref={listRef}
        className="no-scrollbar relative flex snap-x snap-mandatory items-start gap-2 overflow-x-auto overflow-y-hidden px-5 pb-2 md:snap-none md:pb-14 md:gap-4 md:overflow-x-visible md:overflow-y-visible md:px-0"
        style={{ paddingTop: geo ? geo.pad : 30 }}
        data-cursor="drag"
        onMouseLeave={() => setHover(null)}
      >
        {geo && (
          <svg
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-0 text-ink"
            width={geo.width}
            height={geo.pad + geo.sag + 4}
            viewBox={`0 0 ${geo.width} ${geo.pad + geo.sag + 4}`}
          >
            <path d={wire} fill="none" stroke="currentColor" strokeWidth="4" opacity=".05" />
            <path d={wire} fill="none" stroke="currentColor" strokeWidth="1" opacity=".48" />
          </svg>
        )}
        {products.map((p, i) => {
          const active = hover === p.id || leaving === p.id;
          const dim = (hover !== null && !active) || (leaving !== null && leaving !== p.id);
          return (
            <li
              key={p.id}
              data-rail-item
              className="group/rail relative w-[46vw] shrink-0 snap-center px-1.5 sm:w-[33vw] md:w-auto md:min-w-0 md:flex-1"
              style={{ zIndex: active ? 30 : 1, marginTop: geo ? geo.offsets[i] : 0 }}
            >
              <div className="relative">
                <motion.button
                  onClick={() => go(p)}
                  onMouseEnter={() => setHover(p.id)}
                  onFocus={() => setHover(p.id)}
                  onBlur={() => setHover(null)}
                  aria-label={p.name}
                  data-cursor="view"
                  className="relative block w-full cursor-pointer text-left outline-none"
                  animate={{
                    scale: leaving === p.id ? 1.3 : active ? 1.03 : 1,
                    // no vertical lift: the hook must stay seated on the wire
                    y: 0,
                    opacity: dim ? (leaving !== null ? 0 : 0.3) : 1,
                    filter: dim && motionOK ? "blur(4px)" : "blur(0px)",
                  }}
                  transition={{ type: "spring", stiffness: 170, damping: 22, mass: 0.8 }}
                  style={{ transformOrigin: "50% 0%" }}
                >
                  <span
                    className={`block ${theme.sway && motionOK && !active ? "sway" : ""}`}
                    style={{ ["--sway-dur" as string]: `${4.6 + (i % 4) * 0.8}s`, animationDelay: `${-i * 0.7}s` }}
                  >
                    <span className="mx-auto block w-[84%]">
                      <HangingGarment>
                        <img src={p.hanger} alt={p.name} className="garment-shadow object-contain" draggable={false} />
                      </HangingGarment>
                    </span>
                  </span>
                </motion.button>
                {/* price lives outside the lifting button, so it can never ride up onto the garment */}
                <div className="pointer-events-none mt-3 px-1 text-center transition-opacity duration-300 md:absolute md:inset-x-0 md:top-full md:z-40 md:mt-4 md:opacity-0 md:group-focus-within/rail:opacity-100 md:group-hover/rail:opacity-100">
                  <p className="label truncate !text-[10px]">{p.name}</p>
                  <div className="mt-1 flex origin-top scale-[.85] justify-center">
                    <Price price={p.price} old={p.oldPrice} />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-9 flex flex-col items-center gap-5 md:mt-12">
        <p className="label text-center text-muted">
          <span className="hidden md:inline">{c("home.hero.hint")}</span>
          <span className="md:hidden">{c("home.hero.hintMobile")}</span>
        </p>
        <Link href={href("/shop")} className="btn" data-cursor="view">
          {c("common.viewAll")}
        </Link>
      </div>
    </div>
  );
}
