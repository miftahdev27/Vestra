import { requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/uploads";
import { logActivity } from "@/lib/activity";
export async function POST(req: Request) {
  try { await requireAdmin(); } catch { return Response.json({ error: "Unauthorized" }, { status: 401 }); }
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  const results = [], errors: string[] = [];
  for (const f of files) { try { results.push(await saveImage(f)); } catch (e) { errors.push((e as Error).message); } }
  if (results.length) await logActivity("upload", "media", "", results.map((r) => r.name).join(", "));
  return Response.json({ files: results, errors }, { status: results.length || !files.length ? 200 : 400 });
}
