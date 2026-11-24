import type { ReactNode } from "react";
import { guard, adminLang } from "@/lib/admin-server";
import { usingDefaultPassword } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { AdminShell } from "@/components/admin/AdminShell";
export const dynamic = "force-dynamic";
export default async function PanelLayout({ children }: { children: ReactNode }) {
  await guard();
  const [lang, defaultPw, { site }] = await Promise.all([adminLang(), usingDefaultPassword(), getSettings()]);
  return <AdminShell lang={lang} defaultPw={defaultPw} siteName={site.siteNameEn}>{children}</AdminShell>;
}
