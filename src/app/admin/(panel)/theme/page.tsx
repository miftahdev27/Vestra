import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSettings } from "@/lib/content";
import { ThemeEditor } from "@/components/admin/ThemeEditor";
import type { Palette } from "@/lib/settings-defaults";
export default async function ThemePage() {
  const [{ theme }, [row]] = await Promise.all([getSettings(), db.select().from(settings).where(eq(settings.key, "themePresets"))]);
  return <ThemeEditor initial={theme} custom={(row?.value as { name: string; light: Palette; dark: Palette }[]) || []} />;
}
