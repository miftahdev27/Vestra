import { getSettings } from "@/lib/content";
import { SettingsForm } from "@/components/admin/SettingsForm";
export default async function SettingsPage() { const { site } = await getSettings(); return <SettingsForm initial={site} />; }
