"use client";
/** Client context: locale, resolved content dictionary, settings → helpers c(), price(), href(). */
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { Locale } from "@/lib/config";
import type { NavSettings, SiteSettings, ThemeSettings } from "@/lib/settings-defaults";
import { formatPrice, formatNumber } from "@/lib/format";

type Theme = Pick<ThemeSettings, "cursor" | "grain" | "sway" | "loader" | "motion" | "logoLight" | "logoDark">;
type Ctx = { locale: Locale; dict: Record<string, string>; site: SiteSettings; theme: Theme; nav: NavSettings };
const SiteCtx = createContext<Ctx | null>(null);
export function SiteProvider({ value, children }: { value: Ctx; children: ReactNode }) {
  return <SiteCtx.Provider value={value}>{children}</SiteCtx.Provider>;
}
const subscribeRM = (cb: () => void) => { const m = matchMedia("(prefers-reduced-motion: reduce)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
export function useSite() {
  const ctx = useContext(SiteCtx)!;
  const reduced = useSyncExternalStore(subscribeRM, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  return useMemo(() => {
    const { locale, dict, site } = ctx;
    const fmt = { locale, symbol: site.currencySymbol, position: site.currencyPosition, bnDigits: site.bnDigits };
    return {
      ...ctx,
      c: (k: string) => dict[k] ?? k,
      price: (n: number) => formatPrice(n, fmt),
      num: (n: number) => formatNumber(n, fmt),
      href: (p: string) => (p.startsWith("http") ? p : `/${locale}${p === "/" ? "" : p}`),
      L: (en: string, bn: string) => (locale === "bn" && bn ? bn : en),
      siteName: locale === "bn" ? site.siteNameBn || site.siteNameEn : site.siteNameEn,
      motionOK: ctx.theme.motion !== "off" && !reduced,
    };
  }, [ctx, reduced]);
}
