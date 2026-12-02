/**
 * Object storage (any S3-compatible bucket: AWS S3, Cloudflare R2, Neon object storage,
 * Backblaze B2, DigitalOcean Spaces, MinIO…). Configured entirely from env — the app reads
 * the S3_* names and falls back to the AWS_* names that Neon/Vercel tooling injects.
 *
 * URL strategy:
 *  - S3_PUBLIC_URL set  → images are linked straight from the bucket/CDN (bucket must be public).
 *  - S3_PUBLIC_URL empty → objects are streamed through `/media/<key>`, which also works for
 *    private buckets (the bucket never needs public access).
 *
 * When no bucket is configured the app keeps saving images to UPLOAD_DIR (local dev only).
 */
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export type S3Config = {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  /** Base URL images are served from (bucket public domain or a CDN), or null to proxy. */
  publicUrl: string | null;
  /** Folder inside the bucket, no leading/trailing slash. */
  prefix: string;
  /** Env var the access key came from, so a rejected credential can be traced without the values. */
  keySource: string;
  credentials: { accessKeyId: string; secretAccessKey: string };
};

/** Reads an env value, tolerating the quotes some dashboards keep when a value is pasted. */
const env = (key: string) => (process.env[key] || "").trim().replace(/^["']([\s\S]*)["']$/, "$1").trim();
const clean = (v?: string) => (v || "").trim().replace(/\/+$/, "");

/** Returns the bucket config, or null when object storage is not set up. */
export function s3Config(): S3Config | null {
  const bucket = env("S3_BUCKET");
  const accessKeyId = env("S3_ACCESS_KEY_ID") || env("AWS_ACCESS_KEY_ID");
  const secretAccessKey = env("S3_SECRET_ACCESS_KEY") || env("AWS_SECRET_ACCESS_KEY");
  const keySource = env("S3_ACCESS_KEY_ID") ? "S3_ACCESS_KEY_ID" : "AWS_ACCESS_KEY_ID";
  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  const endpoint = clean(env("S3_ENDPOINT") || env("AWS_ENDPOINT_URL_S3")) || undefined;
  const region = env("S3_REGION") || (endpoint ? env("AWS_REGION") || "auto" : "auto");
  const forcePathStyle =
    (env("S3_FORCE_PATH_STYLE") || (endpoint ? "true" : "false")).toLowerCase() === "true";
  const publicUrl = clean(env("S3_PUBLIC_URL")) || null;
  const prefix = (env("S3_PREFIX") || "uploads").replace(/^\/+|\/+$/g, "");

  return {
    bucket,
    region,
    endpoint,
    forcePathStyle,
    publicUrl,
    prefix,
    keySource,
    credentials: { accessKeyId, secretAccessKey },
  };
}

export const storageMode = () => (s3Config() ? "s3" : "local");

/** True when the app runs on a serverless host where local disk writes are lost. */
export const ephemeralFs = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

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

/** Uploads a buffer and returns the URL the site should use. `key` is relative to S3_PREFIX. */
export async function putObject(key: string, body: Buffer, contentType: string): Promise<string> {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  const fullKey = `${cfg.prefix}/${key}`;
  await s3().send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: fullKey,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  // Without a public bucket/CDN domain the file is streamed by /media/[...key] instead.
  return cfg.publicUrl ? `${cfg.publicUrl}/${fullKey}` : `/media/${fullKey}`;
}

/** Streams an object (full key, including the prefix) from the bucket. */
export async function getObject(fullKey: string) {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  return s3().send(new GetObjectCommand({ Bucket: cfg.bucket, Key: fullKey }));
}

/** Deletes an object this app uploaded. Returns true when the URL belonged to the bucket. */
export async function deleteObjectByUrl(url?: string | null): Promise<boolean> {
  const cfg = s3Config();
  if (!cfg || !url) return false;

  const marker = `/${cfg.prefix}/`;
  let key = "";
  if (url.startsWith("/media/")) {
    key = decodeURIComponent(url.slice("/media/".length));
  } else if (cfg.publicUrl && url.startsWith(`${cfg.publicUrl}/`)) {
    key = decodeURIComponent(url.slice(cfg.publicUrl.length + 1));
  } else if (/^https?:\/\//.test(url) && url.includes(marker)) {
    // Objects uploaded before a CDN/domain change can still be cleaned up.
    key = decodeURIComponent(url.slice(url.indexOf(marker) + 1));
  }
  if (!key) return false;
  await s3().send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
  return true;
}
