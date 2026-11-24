import { requireAdmin } from "@/lib/auth";
import { createBackup } from "@/lib/backup";
import { logActivity } from "@/lib/activity";
export const dynamic = "force-dynamic";
export async function GET() {
  try { await requireAdmin(); } catch { return new Response("Unauthorized", { status: 401 }); }
  const data = await createBackup();
  await logActivity("backup", "system");
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="vestra-backup-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.zip"` } });
}
