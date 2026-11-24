import { readFile, stat } from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "@/lib/config";
/** Serves files from UPLOAD_DIR (persistent volume in production). */
const TYPES: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const root = path.resolve(UPLOAD_DIR);
  const file = path.resolve(root, ...parts);
  if (!file.startsWith(root)) return new Response("Forbidden", { status: 403 });
  try {
    await stat(file);
    const buf = await readFile(file);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
