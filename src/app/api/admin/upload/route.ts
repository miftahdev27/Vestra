import { requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/uploads";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  // A body the host refuses to hand over (too large, broken multipart) used to surface as an HTML 500
  // page; answer with JSON so the admin panel can say what actually went wrong.
  let files: File[];
  try {
    const form = await req.formData();
    files = form.getAll("files").filter((f): f is File => f instanceof File);
  } catch (e) {
    return Response.json({ error: `The upload could not be read — try again with fewer or smaller images (${(e as Error).message})` }, { status: 400 });
  }
  const results = [];
  const errors: string[] = [];
  for (const f of files) {
    try {
      results.push(await saveImage(f));
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  if (results.length) await logActivity("upload", "media", "", results.map((r) => r.name).join(", "));
  return Response.json({ files: results, errors }, { status: results.length || !files.length ? 200 : 400 });
}
