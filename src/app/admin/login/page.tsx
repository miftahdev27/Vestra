import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-server";
import { getSettings } from "@/lib/content";
import { LoginForm } from "@/components/admin/LoginForm";
export const dynamic = "force-dynamic";
export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  const [lang, { site }] = await Promise.all([adminLang(), getSettings()]);
  return <LoginForm lang={lang} siteName={site.siteNameEn} />;
}
