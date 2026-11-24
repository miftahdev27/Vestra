/** Locale-aware formatting helpers (prices, numbers, dates). Client-safe. */
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
export type FmtOpts = { locale: string; symbol: string; position?: "before" | "after"; bnDigits?: boolean };
export function formatNumber(n: number, o: Pick<FmtOpts, "locale" | "bnDigits">) {
  const s = Math.round(n).toLocaleString("en-US");
  return o.locale === "bn" && o.bnDigits ? toBnDigits(s) : s;
}
export function formatPrice(n: number, o: FmtOpts) {
  const num = formatNumber(n, o);
  return o.position === "after" ? `${num}${o.symbol}` : `${o.symbol}${num}`;
}
export function discountPct(price: number, old?: number | null) {
  if (!old || old <= price) return 0;
  return Math.round(((old - price) / old) * 100);
}
export function formatDate(d: Date | string, locale: string, bnDigits = false) {
  const s = new Date(d).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  return locale === "bn" && !bnDigits ? s.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c))) : s;
}
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9\u0980-\u09ff]+/g, "-").replace(/^-+|-+$/g, "");
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
