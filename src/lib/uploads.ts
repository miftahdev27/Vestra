/** Image upload pipeline: validate → sharp resize (max 2000px) → WebP + 400px thumbnail → media table.
 *  Images go to the S3-compatible bucket when S3_BUCKET + credentials are set, otherwise to UPLOAD_DIR. */
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { db } from "@/db";
import { media } from "@/db/schema";
import { UPLOAD_DIR } from "./config";
import { ephemeralFs, putObject, s3Config } from "./storage";
export const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
export const MAX_BYTES = 5 * 1024 * 1024;
export async function saveImage(file: File) {
  if (!ALLOWED.includes(file.type)) throw new Error(`${file.name}: only JPG, PNG or WebP allowed`);
  if (file.size > MAX_BYTES) throw new Error(`${file.name}: larger than 5 MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  const now = new Date();
  const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const base = `${file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "image"}-${Date.now().toString(36)}`;
  const img = sharp(buf, { failOn: "none" }).rotate();
  const out = await img.resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  const thumb = await sharp(out.data).resize({ width: 400, height: 400, fit: "inside" }).webp({ quality: 75 }).toBuffer();

  let url: string, thumbUrl: string;
  if (s3Config()) {
    // Objects are public-read + long-lived immutable caching, so they can be served straight from the bucket/CDN.
    url = await putObject(`${sub}/${base}.webp`, out.data, "image/webp");
    thumbUrl = await putObject(`${sub}/${base}-thumb.webp`, thumb, "image/webp");
  } else {
    // Vercel/Lambda disk is ephemeral and read-only outside /tmp: an upload written there would
    // vanish and the URL would 404, so say it plainly instead of saving a broken image.
    if (ephemeralFs()) {
      throw new Error(
        "No image bucket configured on this deployment — set S3_BUCKET with bucket credentials (see README → Object storage), otherwise uploads cannot be stored.",
      );
    }
    const dir = path.resolve(UPLOAD_DIR, sub);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${base}.webp`), out.data);
    await writeFile(path.join(dir, `${base}-thumb.webp`), thumb);
    url = `/uploads/${sub}/${base}.webp`;
    thumbUrl = `/uploads/${sub}/${base}-thumb.webp`;
  }

  const [row] = await db.insert(media).values({ url, thumb: thumbUrl, name: file.name, size: out.info.size, width: out.info.width, height: out.info.height }).returning();
  return row;
}
