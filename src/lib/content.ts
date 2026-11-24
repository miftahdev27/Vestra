/** Server-side loaders for DB-backed settings and content (request-cached). */
import { cache } from "react";
import { db } from "@/db";
import { settings, content } from "@/db/schema";
import { REGISTRY, REGISTRY_MAP } from "./content-registry";
import { DEFAULT_SITE, DEFAULT_THEME, DEFAULT_NAV, DEFAULT_HOME, type SiteSettings, type ThemeSettings, type NavSettings, type HomeSettings } from "./settings-defaults";
import { ensureSeeded } from "./seed";
import type { Locale } from "./config";

export type AllSettings = { site: SiteSettings; theme: ThemeSettings; nav: NavSettings; home: HomeSettings };

export const getSettings = cache(async (): Promise<AllSettings> => {
  await ensureSeeded();
  const rows = await db.select().from(settings);
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
  const theme = { ...DEFAULT_THEME, ...(m.theme as object) } as ThemeSettings;
  theme.light = { ...DEFAULT_THEME.light, ...theme.light };
  theme.dark = { ...DEFAULT_THEME.dark, ...theme.dark };
  return {
    site: {
      ...DEFAULT_SITE, ...(m.site as object),
      social: { ...DEFAULT_SITE.social, ...((m.site as SiteSettings)?.social || {}) },
      payments: Array.isArray((m.site as SiteSettings)?.payments) && (m.site as SiteSettings).payments.length ? (m.site as SiteSettings).payments : DEFAULT_SITE.payments,
    },
    theme,
    nav: { ...DEFAULT_NAV, ...(m.nav as object) },
    home: { ...DEFAULT_HOME, ...(m.home as object) },
  };
});

const getOverrides = cache(async () => {
  await ensureSeeded();
  const rows = await db.select().from(content);
  return Object.fromEntries(rows.map((r) => [r.key, r]));
});

/** Returns resolved dictionary for a locale: DB override → registry default; Bangla falls back to English. */
export const getDict = cache(async (locale: Locale) => {
  const o = await getOverrides();
  const out: Record<string, string> = {};
  for (const r of REGISTRY) {
    const en = o[r.key]?.en || r.en;
    out[r.key] = locale === "bn" ? (o[r.key]?.bn || (o[r.key]?.en ? o[r.key].en : r.bn) || en) : en;
  }
  return out;
});

export async function getContent(locale: Locale) {
  const d = await getDict(locale);
  return (key: string) => d[key] ?? REGISTRY_MAP[key]?.en ?? key;
}

/** Client dictionary excludes large rich-text and SEO entries. */
export async function getClientDict(locale: Locale) {
  const d = await getDict(locale);
  return Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith("pages.") && !k.startsWith("seo.")));
}
