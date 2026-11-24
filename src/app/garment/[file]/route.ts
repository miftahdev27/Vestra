import { garmentSvg } from "@/lib/garments";
/** Serves programmatic placeholder garment SVGs: /garment/{type}-{hex}-{front|back}.svg */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = file.match(/^([a-z]+)-([0-9a-fA-F]{6})-(front|back)\.svg$/);
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(garmentSvg(m[1], m[2], m[3] as "front" | "back"), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
