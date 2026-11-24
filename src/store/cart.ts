/** Cart state (Zustand, persisted to localStorage). */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = { key: string; productId: number; slug: string; name: string; image: string; size: string; color: string; price: number; qty: number; max: number };
type Coupon = { code: string; type: string; value: number; minOrder: number } | null;
type CartState = {
  items: CartItem[]; open: boolean; coupon: Coupon;
  add: (i: Omit<CartItem, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void; remove: (key: string) => void; clear: () => void;
  setOpen: (o: boolean) => void; setCoupon: (c: Coupon) => void;
  /** Merge fresh catalogue data (price/stock/availability) into the persisted bag. */
  applySync: (rows: { key: string; price: number; max: number; available: boolean }[]) => void;
};
export const useCart = create<CartState>()(persist((set) => ({
  items: [], open: false, coupon: null,
  add: (i, qty = 1) => set((s) => {
    const key = `${i.productId}-${i.size}-${i.color}`;
    const ex = s.items.find((x) => x.key === key);
    const items = ex ? s.items.map((x) => (x.key === key ? { ...x, qty: Math.min(x.max, x.qty + qty) } : x)) : [...s.items, { ...i, key, qty: Math.min(i.max, qty) }];
    return { items, open: true };
  }),
  setQty: (key, qty) => set((s) => ({ items: s.items.map((x) => (x.key === key ? { ...x, qty: Math.max(1, Math.min(x.max, qty)) } : x)) })),
  remove: (key) => set((s) => ({ items: s.items.filter((x) => x.key !== key) })),
  clear: () => set({ items: [], coupon: null }),
  setOpen: (open) => set({ open }), setCoupon: (coupon) => set({ coupon }),
  applySync: (rows) => set((s) => {
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const items = s.items
      .filter((it) => byKey.get(it.key)?.available !== false)
      .map((it) => {
        const u = byKey.get(it.key);
        if (!u) return it;
        const max = Math.max(1, u.max);
        return { ...it, price: u.price || it.price, max, qty: Math.min(it.qty, max) };
      });
    return { items };
  }),
}), { name: "vestra-cart", partialize: (s) => ({ items: s.items, coupon: s.coupon }) }));

export const cartSubtotal = (items: CartItem[]) => items.reduce((a, b) => a + b.price * b.qty, 0);
export function couponDiscount(c: Coupon, subtotal: number) {
  if (!c || subtotal < c.minOrder) return 0;
  return c.type === "percent" ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
}
