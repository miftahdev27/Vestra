"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart, cartSubtotal } from "@/store/cart";
import { useSite } from "./SiteProvider";
import { toast } from "sonner";
import { revalidateCart } from "@/app/actions";

export function QtyControl({ value, onChange, max }: { value: number; onChange: (n: number) => void; max: number }) {
  return (
    <div className="inline-flex h-9 items-center border border-line">
      <button aria-label="-" className="flex h-full w-9 items-center justify-center disabled:opacity-30" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={12} /></button>
      <span className="w-8 text-center font-mono text-sm">{value}</span>
      <button aria-label="+" className="flex h-full w-9 items-center justify-center disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={12} /></button>
    </div>
  );
}

export function CartDrawer() {
  const { c, href, price, site } = useSite();
  const { items, open, setOpen, setQty, remove, applySync } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Keep the persisted bag honest: prices, stock and availability can change while it sits in localStorage.
  const synced = useRef(false);
  useEffect(() => {
    if (!mounted || synced.current || !items.length) return;
    synced.current = true;
    revalidateCart(items.map((i) => ({ productId: i.productId, size: i.size, color: i.color, qty: i.qty })))
      .then((r) => {
        const changed = items.some((i) => { const u = r.items.find((x) => x.key === i.key); return u && (u.price !== i.price || (u.available === false) || u.max < i.qty); });
        applySync(r.items);
        if (changed) toast.info(c("cart.updated"));
      })
      .catch(() => { /* offline — the server re-prices at checkout anyway */ });
  }, [mounted, items, applySync, c]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [setOpen]);
  if (!mounted) return null;
  const sub = cartSubtotal(items);
  const left = Math.max(0, site.freeThreshold - sub);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside role="dialog" aria-label={c("cart.title")} className="fixed right-0 top-0 z-[81] flex h-full w-full max-w-md flex-col bg-bg" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}>
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="font-display text-2xl font-bold">{c("cart.title")} <span className="font-mono text-sm text-muted">({items.reduce((a, b) => a + b.qty, 0)})</span></h2>
              <button onClick={() => setOpen(false)} aria-label={c("header.close")}><X /></button>
            </div>
            {items.length > 0 && (
              <div className="border-b border-line px-6 py-3">
                <p className="text-xs text-muted">{left > 0 ? <><span className="font-mono text-ink">{price(left)}</span> {c("cart.freeLeft")}</> : `✓ ${c("common.delivery")}: ${c("common.free")}`}</p>
                <div className="mt-2 h-[3px] bg-line"><motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (sub / site.freeThreshold) * 100)}%` }} /></div>
              </div>
            )}
            <div className="flex-1 overflow-y-auto px-6" data-lenis-prevent>
              {items.length === 0 ? <p className="py-16 text-center text-muted">{c("common.emptyCart")}</p> : items.map((it) => (
                <motion.div layout key={it.key} className="flex gap-4 border-b border-line py-5">
                  <Link href={href(`/product/${it.slug}`)} onClick={() => setOpen(false)} className="h-28 w-24 shrink-0 bg-surface p-2"><img src={it.image} alt={it.name} className="h-full w-full object-contain" /></Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2"><p className="font-medium leading-tight">{it.name}</p><p className="font-mono text-sm">{price(it.price * it.qty)}</p></div>
                    <p className="label mt-1 text-muted">{it.size}{it.color && ` · ${it.color}`}</p>
                    <div className="mt-auto flex items-center justify-between"><QtyControl value={it.qty} max={it.max} onChange={(n) => setQty(it.key, n)} /><button onClick={() => remove(it.key)} className="label text-muted underline hover:text-sale">{c("common.remove")}</button></div>
                  </div>
                </motion.div>
              ))}
            </div>
            {items.length > 0 && (
              <div className="space-y-3 border-t border-line p-6">
                <div className="flex justify-between"><span className="label">{c("common.subtotal")}</span><span className="font-mono">{price(sub)}</span></div>
                <div className="grid grid-cols-2 gap-2">
                  <Link href={href("/cart")} onClick={() => setOpen(false)} className="btn btn-ghost">{c("common.viewCart")}</Link>
                  <Link href={href("/checkout")} onClick={() => setOpen(false)} className="btn btn-accent">{c("common.checkout")}</Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
