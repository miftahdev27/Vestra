import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSettings } from "@/lib/content";
/** "/" → preferred locale (cookie) or the default language from Settings. */
export default async function Root() {
  const c = (await cookies()).get("NEXT_LOCALE")?.value;
  const { site } = await getSettings();
  redirect(`/${c === "en" || c === "bn" ? c : site.defaultLocale}`);
}
