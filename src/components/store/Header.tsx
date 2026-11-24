"use client";
/** Announcement bar + sticky header + mobile full-screen menu + search overlay. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ShoppingBag, Menu, X, ArrowUpRight } from "lucide-react";
import { useSite } from "./SiteProvider";
import { ModeSwitch, LangSwitch } from "./Chrome";
import { useCart } from "@/store/cart";

type SearchItem = { slug: string; name: string; alt?: string; front: string; price: number; category: string };
export function Header({ searchIndex }: { searchIndex: SearchItem[] }) {
  const { c, href, nav, L, siteName, theme, price } = useSite();
  const count = useCart((s) => s.items.reduce((a, b) => a + b.qty, 0));
  const setOpen = useCart((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  useEffect(() => { setMounted(true); const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { document.body.style.overflow = menu || search ? "hidden" : ""; }, [menu, search]);
  const results = useMemo(() => (q.trim() ? searchIndex.filter((p) => `${p.name} ${p.alt || ""} ${p.category}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []), [q, searchIndex]);
  const logo = (
    <Link href={href("/")} className="font-display text-2xl font-extrabold tracking-tighter md:text-[1.7rem]" aria-label={siteName}>
      {theme.logoLight ? (<><img src={theme.logoLight} alt={siteName} className="h-7 w-auto dark:hidden" /><img src={theme.logoDark || theme.logoLight} alt={siteName} className="hidden h-7 w-auto dark:block" /></>) : siteName}
    </Link>
  );
  return (
    <>
      <div className="bg-ink py-2 text-center text-bg"><p className="label px-4 !text-[9px] leading-snug md:!text-[11px]">{c("header.announcement")}</p></div>
      <header className={`sticky top-0 z-50 border-b transition-all duration-500 ${scrolled ? "border-line bg-header/85 backdrop-blur-xl" : "border-transparent bg-header"}`}>
        <div className="mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-4 md:h-[72px] md:px-8">
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {nav.header.map((l) => <Link key={l.href} href={href(l.href)} className="label group relative py-1 hover:text-ink">{L(l.labelEn, l.labelBn)}<span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-ink transition-transform duration-500 group-hover:origin-left group-hover:scale-x-100" /></Link>)}
          </nav>
          <button className="flex items-center gap-2 lg:hidden" onClick={() => setMenu(true)} aria-label={c("header.menu")}><Menu size={20} /><span className="label hidden sm:inline">{c("header.menu")}</span></button>
          {logo}
          <div className="flex items-center justify-end gap-3 md:gap-4">
            <LangSwitch className="hidden md:flex" />
            <ModeSwitch className="hidden md:flex" />
            <button onClick={() => setSearch(true)} aria-label={c("header.search")} className="p-1"><Search size={19} /></button>
            <button onClick={() => setOpen(true)} aria-label={`${c("header.cart")} (${mounted ? count : 0})`} className="relative p-1" data-cursor="view">
              <ShoppingBag size={19} />
              {mounted && count > 0 && <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-ink">{count}</motion.span>}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-[70] flex flex-col bg-bg" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}>
            <div className="flex h-16 items-center justify-between border-b border-line px-4">{logo}<button onClick={() => setMenu(false)} aria-label={c("header.close")}><X /></button></div>
            <nav className="flex flex-1 flex-col justify-center gap-1 overflow-y-auto px-6 py-6" aria-label="Mobile" data-lenis-prevent>
              {nav.header.map((l, i) => (
                <motion.div key={l.href} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.06, duration: 0.6 }}>
                  <Link href={href(l.href)} onClick={() => setMenu(false)} className="flex items-center justify-between gap-4 border-b border-line py-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{L(l.labelEn, l.labelBn)}<ArrowUpRight className="shrink-0 text-muted" /></Link>
                </motion.div>
              ))}
            </nav>
            <div className="flex items-center justify-between border-t border-line p-6"><LangSwitch /><ModeSwitch /></div>
          </motion.div>
        )}
        {search && (
          <motion.div className="fixed inset-0 z-[70] bg-bg/95 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mx-auto max-w-4xl px-6 pt-24">
              <button className="absolute right-6 top-6" onClick={() => setSearch(false)} aria-label={c("header.close")}><X /></button>
              <form onSubmit={(e) => { e.preventDefault(); setSearch(false); router.push(href(`/shop?q=${encodeURIComponent(q)}`)); }}>
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={c("header.searchPlaceholder")} aria-label={c("header.search")}
                  className="w-full border-b border-ink bg-transparent pb-4 font-display text-3xl outline-none placeholder:text-muted md:text-5xl" />
              </form>
              <p className="label mt-3 text-muted">{c("header.searchHint")}</p>
              <ul className="mt-8 grid gap-2">
                {results.map((p) => (
                  <li key={p.slug}><Link href={href(`/product/${p.slug}`)} onClick={() => setSearch(false)} className="flex items-center gap-4 border-b border-line py-3 hover:bg-surface">
                    <img src={p.front} alt="" className="h-16 w-14 shrink-0 object-contain" /><span className="min-w-0 flex-1 truncate font-display text-lg sm:text-xl">{p.name}</span><span className="label hidden shrink-0 text-muted sm:inline">{p.category}</span><span className="shrink-0 font-mono text-sm">{price(p.price)}</span>
                  </Link></li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
