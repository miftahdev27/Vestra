"use client";
/** Global client chrome: custom cursor, first-visit loader, Lenis smooth scroll, theme mode switcher, language switch. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { Sun, Moon, Monitor } from "lucide-react";
import Lenis from "lenis";
import { useSite } from "./SiteProvider";

export function Cursor() {
  const { theme, c } = useSite();
  const dot = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!theme.cursor || !matchMedia("(pointer: fine)").matches) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: MouseEvent) => {
      x = e.clientX; y = e.clientY;
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor], a, button");
      const l = el?.dataset.cursor;
      setLabel(l ? l : el ? "" : null);
    };
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; if (dot.current) dot.current.style.transform = `translate3d(${cx}px,${cy}px,0)`; raf = requestAnimationFrame(loop); };
    window.addEventListener("mousemove", move); loop();
    return () => { window.removeEventListener("mousemove", move); cancelAnimationFrame(raf); document.documentElement.classList.remove("has-cursor"); };
  }, [theme.cursor]);
  if (!on) return null;
  const big = !!label;
  const text = label === "view" ? c("common.cursorView") : label === "drag" ? c("common.cursorDrag") : label === "add" ? c("common.cursorAdd") : label;
  return (
    <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[100] mix-blend-normal" aria-hidden>
      <div className={`flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300 ease-out ${big ? "h-20 w-20 bg-accent text-accent-ink" : label === "" ? "h-9 w-9 border border-ink bg-transparent" : "h-2.5 w-2.5 bg-ink"}`}>
        {big && <span className="label !text-[10px] font-medium">{text}</span>}
      </div>
    </div>
  );
}

export function Loader({ name }: { name: string }) {
  const { theme, c, motionOK } = useSite();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!theme.loader || !motionOK || sessionStorage.getItem("vestra-loaded")) return;
    sessionStorage.setItem("vestra-loaded", "1");
    setShow(true);
    const t = setTimeout(() => setShow(false), 1900);
    return () => clearTimeout(t);
  }, [theme.loader, motionOK]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-ink text-bg" exit={{ y: "-100%" }} transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}>
          <div className="flex overflow-hidden font-display text-[16vw] font-extrabold leading-none tracking-tighter md:text-[10vw]">
            {name.split("").map((ch, i) => (
              <motion.span key={i} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>{ch}</motion.span>
            ))}
          </div>
          <motion.div className="mt-6 h-px w-40 origin-left bg-accent" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.3, ease: "easeInOut" }} />
          <p className="label mt-4 opacity-60">{c("header.loader")}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SmoothScroll() {
  const { motionOK } = useSite();
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  useEffect(() => {
    if (!motionOK) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenisRef.current = lenis;
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, [motionOK]);
  useEffect(() => { lenisRef.current?.scrollTo(0, { immediate: true }); }, [pathname]);
  return null;
}

/* ---- Light / Dark / System mode ---- */
type Mode = "light" | "dark" | "system";
const listeners = new Set<() => void>();
const getMode = (): Mode => (localStorage.getItem("vestra-mode") as Mode) || (document.documentElement.dataset.defaultMode === "dark" ? "dark" : "light");
function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const el = document.documentElement;
  el.classList.add("theme-transition");
  el.classList.toggle("dark", dark);
  setTimeout(() => el.classList.remove("theme-transition"), 500);
}
export function setMode(m: Mode) { localStorage.setItem("vestra-mode", m); apply(m); listeners.forEach((l) => l()); }
export function useMode() {
  const mode = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, getMode, () => "light" as Mode);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const h = () => { if (getMode() === "system") apply("system"); };
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);
  return mode;
}
export function ModeSwitch({ className }: { className?: string }) {
  const mode = useMode();
  const opts: [Mode, typeof Sun, string][] = [["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", Monitor, "System"]];
  return (
    <div className={`flex items-center rounded-full border border-line p-0.5 ${className || ""}`} role="radiogroup" aria-label="Color mode">
      {opts.map(([m, Icon, l]) => (
        <button key={m} role="radio" aria-checked={mode === m} aria-label={l} title={l} onClick={() => setMode(m)}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${mode === m ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>
          <Icon size={13} />
        </button>
      ))}
    </div>
  );
}
export function LangSwitch({ className }: { className?: string }) {
  const { locale } = useSite();
  const pathname = usePathname();
  const to = (l: string) => { const parts = pathname.split("/"); parts[1] = l; return parts.join("/") || `/${l}`; };
  return (
    <div className={`label flex items-center gap-1 ${className || ""}`}>
      {(["en", "bn"] as const).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span className="text-line">|</span>}
          <a href={to(l)} onClick={(e) => { e.preventDefault(); document.cookie = `NEXT_LOCALE=${l};path=/;max-age=31536000`; window.location.href = to(l) + window.location.search; }}
            aria-current={locale === l} className={`${locale === l ? "text-ink" : "text-muted hover:text-ink"} ${l === "bn" ? "font-[family-name:var(--f-hind)] normal-case tracking-normal" : ""}`}>
            {l === "en" ? "EN" : "বাংলা"}
          </a>
        </span>
      ))}
    </div>
  );
}
