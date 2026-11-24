import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin } from "./auth";
import { ADMIN_DICT, type AdminKey } from "./admin-i18n";
/** Server helpers for admin pages: auth guard + language. */
export async function guard() { if (!(await isAdmin())) redirect("/admin/login"); }
export async function adminLang(): Promise<"en" | "bn"> { return (await cookies()).get("admin_lang")?.value === "bn" ? "bn" : "en"; }
export async function adminT() { const l = await adminLang(); return (k: AdminKey) => ADMIN_DICT[l][k] || ADMIN_DICT.en[k]; }
