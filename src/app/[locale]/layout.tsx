import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Toaster } from "sonner";
import { isLocale, LOCALES } from "@/lib/config";
import { getSettings, getClientDict, getContent } from "@/lib/content";
import { getAllProducts } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { SiteProvider } from "@/components/store/SiteProvider";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Cursor, Loader, SmoothScroll } from "@/components/store/Chrome";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return LOCALES.map((locale) => ({ locale })); }

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ site, theme, nav }, dict, products] = await Promise.all([getSettings(), getClientDict(locale), getAllProducts(locale)]);
  const siteName = locale === "bn" ? site.siteNameBn || site.siteNameEn : site.siteNameEn;

  // Maintenance mode: visitors see a holding page; logged-in admin still sees the site.
  if (site.maintenance && !(await isAdmin())) {
    const c = await getContent(locale);
    return (
      <main className="grain flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="label text-muted">{siteName}</p>
        <h1 className="h-1 max-w-3xl">{c("maintenance.title")}</h1>
        <p className="max-w-md text-muted">{c("maintenance.body")}</p>
      </main>
    );
  }
  const searchIndex = products.map((p) => ({ slug: p.slug, name: p.name, alt: p.nameAlt, front: p.front, price: p.price, category: p.categoryName }));
  const t = { cursor: theme.cursor, grain: theme.grain, sway: theme.sway, loader: theme.loader, motion: theme.motion, logoLight: theme.logoLight, logoDark: theme.logoDark };
  return (
    <SiteProvider value={{ locale, dict, site, theme: t, nav }}>
      <div className={theme.grain ? "grain" : ""}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">Skip to content</a>
        <Header searchIndex={searchIndex} />
        <main id="main" className="min-h-[60vh]">{children}</main>
        <Footer />
        <CartDrawer />
        <Cursor />
        <Loader name={siteName} />
        <SmoothScroll />
        <Toaster position="bottom-center" toastOptions={{ style: { borderRadius: 2, fontFamily: "var(--font-body)" } }} />
      </div>
    </SiteProvider>
  );
}
