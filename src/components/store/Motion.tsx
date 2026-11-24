"use client";
/** Small motion primitives: Reveal, SplitWords, Magnetic, Marquee, ImageReveal. All respect reduced motion. */
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useRef, type ReactNode, type CSSProperties } from "react";
import { useSite } from "./SiteProvider";

const ease = [0.2, 0.8, 0.2, 1] as const;
export function Reveal({ children, delay = 0, className, y = 40 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const { motionOK } = useSite();
  if (!motionOK) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay, ease }}>
      {children}
    </motion.div>
  );
}
export function SplitWords({ text, className, delay = 0, as = "h2" }: { text: string; className?: string; delay?: number; as?: "h1" | "h2" | "p" }) {
  const { motionOK } = useSite();
  const Tag = motion[as];
  if (!motionOK) { const T = as; return <T className={className}>{text}</T>; }
  return (
    <Tag className={className} initial="h" whileInView="s" viewport={{ once: true }} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.16em] -mb-[0.16em] align-top" aria-hidden>
          <motion.span className="inline-block" variants={{ h: { y: "110%" }, s: { y: 0 } }} transition={{ duration: 0.9, delay: delay + i * 0.06, ease }}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </Tag>
  );
}
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  const y = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  return (
    <motion.div ref={ref} className={className} style={{ x, y, display: "inline-block" }}
      onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = ref.current!.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}
export function Marquee({ text, className, speed = 30, reverse }: { text: string; className?: string; speed?: number; reverse?: boolean }) {
  const parts = Array.from({ length: 6 }, () => text);
  return (
    <div className={`overflow-hidden whitespace-nowrap ${className || ""}`} aria-label={text}>
      <div className="marquee" style={{ "--dur": `${speed}s`, animationDirection: reverse ? "reverse" : "normal" } as CSSProperties} aria-hidden>
        {[...parts, ...parts].map((t, i) => <span key={i} className="px-6">{t} <span className="opacity-40">✦</span></span>)}
      </div>
    </div>
  );
}
export function ImageReveal({ src, alt, className, imgClassName }: { src: string; alt: string; className?: string; imgClassName?: string }) {
  const { motionOK } = useSite();
  return (
    <div className={`relative overflow-hidden ${className || ""}`}>
      <motion.img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${imgClassName || ""}`}
        initial={motionOK ? { scale: 1.25, clipPath: "inset(100% 0 0 0)" } : false} whileInView={{ scale: 1, clipPath: "inset(0% 0 0 0)" }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 1.3, ease }} />
    </div>
  );
}
