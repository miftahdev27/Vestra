/** Pure bulk-pricing math, shared by the admin preview (client) and the server action. */
export type BulkOp = "incPct" | "decPct" | "incFixed" | "decFixed" | "set" | "sale" | "endSale";
export const BULK_OPS: BulkOp[] = ["incPct", "decPct", "incFixed", "decFixed", "set", "sale", "endSale"];
const r10 = (n: number) => Math.max(0, Math.round(n / 10) * 10);
export function applyOp(p: { price: number; oldPrice: number | null }, op: BulkOp, v: number): { price: number; oldPrice: number | null } {
  switch (op) {
    case "incPct": return { ...p, price: r10(p.price * (1 + v / 100)) };
    case "decPct": return { ...p, price: r10(p.price * (1 - v / 100)) };
    case "incFixed": return { ...p, price: Math.max(0, p.price + v) };
    case "decFixed": return { ...p, price: Math.max(0, p.price - v) };
    case "set": return { ...p, price: Math.max(0, v) };
    case "sale": { const base = p.oldPrice && p.oldPrice > p.price ? p.oldPrice : p.price; return { oldPrice: base, price: r10(base * (1 - v / 100)) }; }
    case "endSale": return p.oldPrice && p.oldPrice > p.price ? { price: p.oldPrice, oldPrice: null } : p;
  }
}
