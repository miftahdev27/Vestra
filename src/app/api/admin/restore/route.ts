import { requireAdmin } from "@/lib/auth";
import { restoreBackup } from "@/lib/backup";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
export async function POST(req: Request) {
  try { await requireAdmin(); } catch { return Response.json({ error: "Unauthorized" }, { status: 401 }); }
  const f = (await req.formData()).get("file");
  if (!(f instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  try { const r = await restoreBackup(await f.arrayBuffer()); await logActivity("restore", "system", "", `${r.tables} tables, ${r.files} files`); revalidatePath("/", "layout"); return Response.json(r); }
  catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}
