/** Image upload pipeline: validate → sharp resize (max 2000px) → WebP + 400px thumbnail → media table.
 *  Images go to the S3-compatible bucket when S3_BUCKET + credentials are set, otherwise to UPLOAD_DIR.
 *  sharp is loaded lazily: if its native binary is missing the original file is stored instead. */
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import { media } from "@/db/schema";
import { UPLOAD_DIR } from "./config";
import { loadSharp } from "./sharp";
import { ephemeralFs, putObject, s3Config } from "./storage";

export const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
export const MAX_BYTES = 5 * 1024 * 1024;

const extFor = (type: string) => (type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : "webp");

export async function saveImage(file: File) {
  if (!ALLOWED.includes(file.type)) throw new Error(`${file.name}: only JPG, PNG or WebP allowed`);
  if (file.size > MAX_BYTES) throw new Error(`${file.name}: larger than 5 MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  const now = new Date();
  const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const base = `${file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "image"}-${Date.now().toString(36)}`;

  // Without working sharp the original bytes are kept: a bigger file is far better than a lost upload.
  let out = buf;
  let thumb: Buffer | null = null;
  let contentType = file.type;
  let ext = extFor(file.type);
  let width = 0;
  let height = 0;
  const sharp = await loadSharp();
  if (sharp) {
    try {
      const resized = await sharp(buf, { failOn: "none" })
        .rotate()
        .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer({ resolveWithObject: true });
      out = resized.data;
      width = resized.info.width;
      height = resized.info.height;
      thumb = await sharp(resized.data).resize({ width: 400, height: 400, fit: "inside" }).webp({ quality: 75 }).toBuffer();
      contentType = "image/webp";
      ext = "webp";
    } catch (e) {
      console.error(`[uploads] ${file.name}: sharp could not process the image, storing the original:`, (e as Error).message);
    }
  }

  let url: string;
  let thumbUrl: string;
  if (s3Config()) {
    url = await putObject(`${sub}/${base}.${ext}`, out, contentType);
    thumbUrl = thumb ? await putObject(`${sub}/${base}-thumb.webp`, thumb, "image/webp") : url;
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
    await writeFile(path.join(dir, `${base}.${ext}`), out);
    if (thumb) await writeFile(path.join(dir, `${base}-thumb.webp`), thumb);
    url = `/uploads/${sub}/${base}.${ext}`;
    thumbUrl = thumb ? `/uploads/${sub}/${base}-thumb.webp` : url;
  }

  const [row] = await db
    .insert(media)
    .values({ url, thumb: thumbUrl, name: file.name, size: out.length, width, height })
    .returning();
  return row;
}
