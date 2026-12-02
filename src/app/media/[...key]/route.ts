import { getObject, s3Config } from "@/lib/storage";
/** Serves bucket objects at a stable URL — works with private buckets (no public bucket needed). */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (!s3Config()) return new Response("Not found", { status: 404 });
  const { key: parts } = await params;
  const fullKey = parts.map((p) => decodeURIComponent(p)).join("/");
  if (fullKey.includes("..")) return new Response("Forbidden", { status: 403 });
  try {
    const obj = await getObject(fullKey);
    const body = obj.Body as unknown as ReadableStream<Uint8Array> | undefined;
    if (!body) return new Response("Not found", { status: 404 });
    return new Response(body, {
      headers: {
        "Content-Type": obj.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        ...(obj.ContentLength ? { "Content-Length": String(obj.ContentLength) } : {}),
        ...(obj.ETag ? { ETag: obj.ETag } : {}),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
