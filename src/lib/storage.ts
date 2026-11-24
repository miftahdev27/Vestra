/**
 * Object storage (any S3-compatible bucket: AWS S3, Cloudflare R2, Backblaze B2,
 * DigitalOcean Spaces, MinIO…). Configured entirely from env — when the S3_* vars
 * are absent the app keeps saving images to UPLOAD_DIR exactly as before.
 */
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export type S3Config = {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  /** Base URL images are served from (bucket public domain or a CDN). */
  publicUrl: string;
  /** Folder inside the bucket, no leading/trailing slash. */
  prefix: string;
  credentials: { accessKeyId: string; secretAccessKey: string };
};

const clean = (v?: string) => (v || "").trim().replace(/\/+$/, "");

/** Returns the bucket config, or null when object storage is not set up. */
export function s3Config(): S3Config | null {
  const bucket = (process.env.S3_BUCKET || "").trim();
  const accessKeyId = (process.env.S3_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.S3_SECRET_ACCESS_KEY || "").trim();
  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  const endpoint = clean(process.env.S3_ENDPOINT) || undefined;
  const region = (process.env.S3_REGION || "").trim() || "auto";
  const forcePathStyle = (process.env.S3_FORCE_PATH_STYLE || (endpoint ? "true" : "false")).toLowerCase() === "true";
  const publicUrl =
    clean(process.env.S3_PUBLIC_URL) ||
    (endpoint
      ? `${endpoint}${forcePathStyle ? `/${bucket}` : ""}`
      : `https://${bucket}.s3.${region === "auto" ? "amazonaws.com" : `${region}.amazonaws.com`}`);
  const prefix = (process.env.S3_PREFIX || "uploads").replace(/^\/+|\/+$/g, "");

  return { bucket, region, endpoint, forcePathStyle, publicUrl, prefix, credentials: { accessKeyId, secretAccessKey } };
}

export const storageMode = () => (s3Config() ? "s3" : "local");

let client: S3Client | null = null;
function s3(): S3Client {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  if (!client) {
    client = new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: cfg.forcePathStyle,
      credentials: cfg.credentials,
    });
  }
  return client;
}

/** Uploads a buffer and returns its public URL. `key` is relative to S3_PREFIX. */
export async function putObject(key: string, body: Buffer, contentType: string): Promise<string> {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  const fullKey = `${cfg.prefix}/${key}`;
  await s3().send(new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: fullKey,
    Body: body,
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return `${cfg.publicUrl}/${fullKey}`;
}

/** Deletes an object this app uploaded. Returns true when the URL belonged to the bucket. */
export async function deleteObjectByUrl(url?: string | null): Promise<boolean> {
  const cfg = s3Config();
  if (!cfg || !url || !/^https?:\/\//.test(url)) return false;
  const base = `${cfg.publicUrl}/`;
  // Prefer an exact public-URL match; fall back to the bucket prefix so objects uploaded
  // before a CDN/domain change can still be cleaned up.
  const marker = `/${cfg.prefix}/`;
  const key = url.startsWith(base)
    ? decodeURIComponent(url.slice(base.length))
    : url.includes(marker) ? decodeURIComponent(url.slice(url.indexOf(marker) + 1)) : "";
  if (!key) return false;
  await s3().send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
  return true;
}
