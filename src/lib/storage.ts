/**
 * Object storage (any S3-compatible bucket: AWS S3, Cloudflare R2, Neon object storage,
 * Backblaze B2, DigitalOcean Spaces, MinIO…). Configured entirely from env — the app reads
 * the S3_* names and falls back to the AWS_* names that Neon/Vercel tooling injects.
 * Both pairs are tried: a stale S3_* key is rejected by the bucket, so the same object call
 * is retried once with the AWS_* credentials instead of failing the upload.
 *
 * URL strategy:
 *  - S3_PUBLIC_URL set  → images are linked straight from the bucket/CDN (bucket must be public).
 *  - S3_PUBLIC_URL empty → objects are streamed through `/media/<key>`, which also works for
 *    private buckets (the bucket never needs public access).
 *
 * When no bucket is configured the app keeps saving images to UPLOAD_DIR (local dev only).
 */
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

type Credentials = { accessKeyId: string; secretAccessKey: string };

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
  credentials: Credentials;
};

/** Reads an env value, tolerating the quotes some dashboards keep when a value is pasted. */
const env = (key: string) => (process.env[key] || "").trim().replace(/^[\"']([\s\S]*)[\"']$/, "$1").trim();
const clean = (v?: string) => (v || "").trim().replace(/\/+$/, "");

/** Every credential pair configured on the deployment, in the order they are tried. */
function credentialPairs(): { keySource: string; credentials: Credentials }[] {
  const pairs: { keySource: string; credentials: Credentials }[] = [];
  const add = (keySource: string, accessKeyId: string, secretAccessKey: string) => {
    if (!accessKeyId || !secretAccessKey) return;
    if (pairs.some((p) => p.credentials.accessKeyId === accessKeyId && p.credentials.secretAccessKey === secretAccessKey)) return;
    pairs.push({ keySource, credentials: { accessKeyId, secretAccessKey } });
  };
  add("S3_ACCESS_KEY_ID", env("S3_ACCESS_KEY_ID"), env("S3_SECRET_ACCESS_KEY"));
  add("AWS_ACCESS_KEY_ID", env("AWS_ACCESS_KEY_ID"), env("AWS_SECRET_ACCESS_KEY"));
  return pairs;
}

/** Names the env vars the configured credentials came from, for error messages. */
export const credentialSourceLabel = () => credentialPairs().map((p) => p.keySource).join(" → ");

/** Returns the bucket config, or null when object storage is not set up. */
export function s3Config(): S3Config | null {
  const bucket = env("S3_BUCKET");
  const pair = credentialPairs()[0];
  if (!bucket || !pair) return null;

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
    keySource: pair.keySource,
    credentials: pair.credentials,
  };
}

export const storageMode = () => (s3Config() ? "s3" : "local");

/** True when the app runs on a serverless host where local disk writes are lost. */
export const ephemeralFs = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

/** One client per endpoint + credential pair, so a retry does not build a second client. */
const clients = new Map<string, S3Client>();
function clientFor(cfg: S3Config, credentials: Credentials): S3Client {
  const cacheKey = `${cfg.endpoint || "aws"}|${cfg.region}|${credentials.accessKeyId}`;
  let client = clients.get(cacheKey);
  if (!client) {
    client = new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: cfg.forcePathStyle,
      credentials,
    });
    clients.set(cacheKey, client);
  }
  return client;
}

/** True when the bucket rejected the credentials (unknown/expired key), so the other pair is worth trying. */
function isCredentialError(e: unknown) {
  const err = e as { name?: string; Code?: string; message?: string; $metadata?: { httpStatusCode?: number } } | null;
  const code = err?.Code || err?.name || "";
  if (
    ["InvalidAccessKeyId", "SignatureDoesNotMatch", "UnrecognizedClientException", "AuthFailure", "ExpiredToken"].includes(code)
  ) {
    return true;
  }
  const status = err?.$metadata?.httpStatusCode;
  if (status === 401 || status === 403) return true;
  return /The AWS Access Key Id you provided does not exist|security token included in the request is invalid/i.test(
    err?.message || "",
  );
}

/** Runs a bucket call, retrying once with the AWS_* pair when the S3_* key is rejected. */
async function send<T>(run: (client: S3Client) => Promise<T>): Promise<T> {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  const pairs = credentialPairs();
  let lastError: unknown = new Error("Object storage is not configured");
  for (let i = 0; i < pairs.length; i++) {
    try {
      return await run(clientFor(cfg, pairs[i].credentials));
    } catch (e) {
      lastError = e;
      const next = pairs[i + 1];
      if (!next || !isCredentialError(e)) throw e;
      console.warn(`[storage] ${pairs[i].keySource} credentials were rejected — retrying with ${next.keySource}`);
    }
  }
  throw lastError;
}

/** Uploads a buffer and returns the URL the site should use. `key` is relative to S3_PREFIX. */
export async function putObject(key: string, body: Buffer, contentType: string): Promise<string> {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  const fullKey = `${cfg.prefix}/${key}`;
  await send((client) =>
    client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: fullKey,
        Body: body,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    ),
  );
  // Without a public bucket/CDN domain the file is streamed by /media/[...key] instead.
  return cfg.publicUrl ? `${cfg.publicUrl}/${fullKey}` : `/media/${fullKey}`;
}

/** Streams an object (full key, including the prefix) from the bucket. */
export async function getObject(fullKey: string) {
  const cfg = s3Config();
  if (!cfg) throw new Error("Object storage is not configured");
  return send((client) => client.send(new GetObjectCommand({ Bucket: cfg.bucket, Key: fullKey })));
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
  await send((client) => client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key })));
  return true;
}
