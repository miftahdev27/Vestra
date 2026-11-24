"use client";
/** Admin layout chrome: collapsible sidebar, top bar (language, mode, Cmd+K search, logout), default-password banner. */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { LayoutDashboard, Package, ShoppingCart, Layers, Mail, Users, TicketPercent, FileText, Palette, Image as ImageIcon, History, Settings, LogOut, Menu, X, Search, ExternalLink, AlertTriangle } from "lucide-react";
import { AdminI18n, ConfirmHost, useT } from "./ui";
import { ModeSwitch } from "@/components/store/Chrome";
import { adminSearch } from "@/app/admin/actions";
import type { AdminKey } from "@/lib/admin-i18n";
import { setClientCookie } from "@/lib/client-cookie";

const NAV: [string, AdminKey, typeof Package][] = [
  ["/admin", "dashboard", LayoutDashboard], ["/admin/products", "products", Package], ["/admin/orders", "orders", ShoppingCart], ["/admin/collections", "collections", Layers],
  ["/admin/content", "content", FileText], ["/admin/theme", "theme", Palette], ["/admin/media", "media", ImageIcon], ["/admin/messages", "messages", Mail],
  ["/admin/subscribers", "subscribers", Users], ["/admin/coupons", "coupons", TicketPercent], ["/admin/activity", "activity", History], ["/admin/settings", "settings", Settings],
];

function Palette_({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ products: { id: number; name: string; sku: string }[]; orders: { id: number; orderNumber: string; name: string }[] }>({ products: [], orders: [] });
  useEffect(() => { if (!open) return; const id = setTimeout(async () => setRes(await adminSearch(q)), 200); return () => clearTimeout(id); }, [q, open]);
  if (!open) return null;
  const pages = NAV.filter(([, k]) => t(k).toLowerCase().includes(q.toLowerCase()));
  const go = (href: string) => { onClose(); setQ(""); router.push(href); };
  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-[6px] border border-line bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4"><Search size={16} className="text-muted" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchAnything")} className="h-12 flex-1 bg-transparent text-sm outline-none" onKeyDown={(e) => e.key === "Escape" && onClose()} /><kbd className="rounded border border-line px-1.5 font-mono text-[10px] text-muted">ESC</kbd></div>
        <div className="max-h-[50vh] overflow-y-auto p-2 text-sm">
          {pages.map(([href, k, Icon]) => <button key={href} onClick={() => go(href)} className="flex w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-bg"><Icon size={15} className="text-muted" />{t(k)}</button>)}
          {res.products.map((p) => <button key={`p${p.id}`} onClick={() => go(`/admin/products/${p.id}`)} className="flex w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-bg"><Package size={15} className="text-muted" />{p.name}<span className="ml-auto font-mono text-[11px] text-muted">{p.sku}</span></button>)}
          {res.orders.map((o) => <button key={`o${o.id}`} onClick={() => go(`/admin/orders/${o.id}`)} className="flex w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-bg"><ShoppingCart size={15} className="text-muted" />{o.orderNumber}<span className="ml-auto text-xs text-muted">{o.name}</span></button>)}
          {!pages.length && !res.products.length && !res.orders.length && <p className="px-3 py-6 text-center text-muted">{t("noResults")}</p>}
        </div>
      </div>
    </div>
  );
}

function Shell({ children, defaultPw, siteName }: { children: ReactNode; defaultPw: boolean; siteName: string }) {
  const { t, lang } = useT();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pal, setPal] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((v) => !v); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  useEffect(() => setOpen(false), [pathname]);
  const setLang = (l: string) => { setClientCookie("admin_lang", l); router.refresh(); };
  const logout = async () => { await fetch("/api/admin/logout", { method: "POST" }); router.push("/admin/login"); };
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <div className="min-h-screen bg-bg text-ink" lang={lang}>
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-line bg-surface transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"} no-print`}>
        <div className="flex h-14 items-center justify-between border-b border-line px-5"><Link href="/admin" className="font-display text-xl font-extrabold tracking-tighter">{siteName}<span className="ml-1 align-super font-mono text-[9px] text-muted">ADMIN</span></Link><button className="lg:hidden" onClick={() => setOpen(false)} aria-label={t("close")}><X size={18} /></button></div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label="Admin">
          {NAV.map(([href, k, Icon]) => <Link key={href} href={href} className={`mb-0.5 flex items-center gap-3 rounded-[3px] px-3 py-2 text-sm transition ${isActive(href) ? "bg-ink text-bg" : "text-muted hover:bg-bg hover:text-ink"}`}><Icon size={16} />{t(k)}</Link>)}
        </nav>
        <div className="border-t border-line p-3"><Link href="/" target="_blank" className="flex items-center gap-3 rounded px-3 py-2 text-sm text-muted hover:text-ink"><ExternalLink size={16} />{t("viewSite")}</Link><button onClick={logout} className="flex w-full items-center gap-3 rounded px-3 py-2 text-sm text-muted hover:text-sale"><LogOut size={16} />{t("logout")}</button></div>
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="lg:pl-60">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur md:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={20} /></button>
          <button onClick={() => setPal(true)} className="flex h-9 flex-1 items-center gap-2 rounded-[3px] border border-line bg-surface px-3 text-left text-sm text-muted md:max-w-sm"><Search size={14} /><span className="flex-1 truncate">{t("searchAnything")}</span><kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] sm:inline">⌘K</kbd></button>
          <div className="ml-auto flex items-center gap-3">
            <div className="flex rounded-[3px] border border-line p-0.5 text-xs">{(["en", "bn"] as const).map((l) => <button key={l} onClick={() => setLang(l)} className={`rounded-[2px] px-2 py-1 ${lang === l ? "bg-ink text-bg" : "text-muted"}`}>{l === "en" ? "EN" : "বাংলা"}</button>)}</div>
            <ModeSwitch className="hidden sm:flex" />
          </div>
        </header>
        {defaultPw && <div className="no-print flex items-center gap-2 border-b border-sale/30 bg-sale/10 px-4 py-2 text-xs text-sale md:px-6"><AlertTriangle size={14} />{t("defaultPw")} <Link href="/admin/settings#security" className="underline">{t("settings")}</Link></div>}
        <main className="mx-auto max-w-[1400px] p-4 md:p-6">{children}</main>
      </div>
      <Palette_ open={pal} onClose={() => setPal(false)} />
      <ConfirmHost />
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
export function AdminShell({ lang, ...p }: { lang: "en" | "bn"; children: ReactNode; defaultPw: boolean; siteName: string }) {
  return <AdminI18n lang={lang}><Shell {...p} /></AdminI18n>;
}
