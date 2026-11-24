import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { fontVars } from "@/lib/fonts";
import { getSettings } from "@/lib/content";
import { themeCss, modeScript } from "@/lib/theme-css";

export async function generateMetadata(): Promise<Metadata> {
  const { site, theme } = await getSettings();
  return {
    metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
    title: { default: `${site.siteNameEn} — ${site.taglineEn}`, template: `%s` },
    description: site.taglineEn,
    icons: theme.favicon ? { icon: theme.favicon } : undefined,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const locale = h.get("x-locale") || "en";
  const { theme } = await getSettings();
  return (
    <html lang={locale} suppressHydrationWarning data-motion={theme.motion} data-default-mode={theme.defaultMode}>
      <head>
        <style id="vestra-theme" dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
        <Script id="vestra-mode" strategy="beforeInteractive">
          {modeScript(theme.defaultMode)}
        </Script>
      </head>
      <body className={`${fontVars} antialiased`}>{children}</body>
    </html>
  );
}
