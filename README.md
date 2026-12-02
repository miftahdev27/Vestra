# VESTRA — editorial streetwear store + full CMS admin

*“Wear the quiet loud.”* A bilingual (English / বাংলা) fashion e-commerce site whose home page is a
physical **clothing rail**, plus a complete admin panel: products, pricing tools, orders, CMS for every
word on the site, theme editor, media library, activity log, backup/restore.

> **Stack note:** the brief asked for Prisma + SQLite. This project runs on the platform's
> **Next.js 16 (App Router) + Drizzle ORM + PostgreSQL** stack. Everything else (Tailwind v4, Framer Motion,
> GSAP ScrollTrigger, Lenis, Zustand, Zod, lucide, sharp, recharts) is as specified. Money is stored as integer taka.

## Quick start
```bash
npm install
cp .env.example .env            # set DATABASE_URL, SESSION_SECRET, ADMIN_PASSWORD
npx drizzle-kit push            # create tables (uses drizzle.config.json)
npx tsx scripts/seed.ts         # optional: seeds demo data (also happens automatically on first request)
npm run dev                     # http://localhost:3000  → redirects to /en
npm run build && npm start      # production
```
- Storefront: `/en/...` and `/bn/...` (language remembered in the `NEXT_LOCALE` cookie)
- Admin: **`/admin`** — default password **`12345`** (from `ADMIN_PASSWORD`, checked only on the server)

## Environment variables
| Var | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `ADMIN_PASSWORD` | Admin password until one is set in Settings (default `12345`) |
| `SESSION_SECRET` | **Required in prod.** Signs the 7-day httpOnly admin JWT cookie |
| `UPLOAD_DIR` | Upload folder (default `./uploads`), served at `/uploads/*` when object storage is off |
| `S3_BUCKET` | Object-storage bucket for uploads (S3, R2, B2, Spaces, MinIO). Empty = save to `UPLOAD_DIR` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Bucket credentials |
| `S3_ENDPOINT` | Service endpoint for non-AWS S3 (leave empty for AWS) |
| `S3_REGION` | Bucket region (default `auto`) |
| `S3_PUBLIC_URL` | Optional public/CDN base URL (no trailing slash). Empty = images streamed at `/media/*` |
| `S3_PREFIX` | Folder inside the bucket (default `uploads`) |
| `S3_FORCE_PATH_STYLE` | `true`/`false`; defaults to `true` when `S3_ENDPOINT` is set |
| `SITE_URL` | Canonical/OG/sitemap base URL |
| `INSECURE_COOKIES` | `1` only when serving over plain HTTP |

## Object storage (S3 / R2 / B2 / MinIO)

All admin image uploads — product photos, hanger images, the background remover, media library — go through
`src/lib/uploads.ts`. If `S3_BUCKET` plus an access key/secret are set (the `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` and `AWS_REGION` names that Neon object storage injects also work),
the resized WebP (max 2000px) and its 400px thumbnail are uploaded to the bucket and the media row stores the URL.
Images are **not** stored in Postgres — only URL, name and dimensions.

- Private bucket (no public access, e.g. Neon object storage): leave `S3_PUBLIC_URL` empty. Uploads are saved as
  `/media/<key>` and streamed by `src/app/media/[...key]/route.ts` with the server credentials, with a one-year
  immutable cache header. Nothing in the bucket needs to be public.
- Public bucket/CDN: set `S3_PUBLIC_URL` and images are linked straight from it.
- Cloudflare R2: `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`, `S3_REGION=auto`,
  `S3_PUBLIC_URL=https://pub-xxxx.r2.dev` (or your custom domain), path style on.
- AWS S3: leave `S3_ENDPOINT` empty, set `S3_REGION`; the bucket must allow public reads (or use CloudFront) —
  otherwise skip `S3_PUBLIC_URL` and use the `/media/*` proxy.
- MinIO: `S3_ENDPOINT=http://host:9000`, path style on.
- Vercel/Lambda: a bucket is required; without one the upload form reports “No image bucket configured on this
  deployment” instead of writing to a disk that is wiped after the request.
- With no bucket at all (local dev, VPS/Docker) uploads keep going to `UPLOAD_DIR` and are served at `/uploads/*`.

The bucket needs `s3:PutObject` and `s3:DeleteObject` for the access key (Delete keeps the media library in sync).
Backups include the database and settings; image files stay in the bucket, so back those up with your provider's
own snapshot/versioning.

## Deploy (Dokploy / any VPS)
1. Create a PostgreSQL service; set `DATABASE_URL`.
2. Build with the included `Dockerfile`. Mount a **persistent volume at `/data/uploads`** (UPLOAD_DIR).
3. Set `SESSION_SECRET` (long random) and `SITE_URL`. The container runs `drizzle-kit push` then `npm start`.
4. Postgres data lives in the Postgres service volume; use **Admin → Settings → Download backup** for
   one-click zip backups (all tables as JSON + uploads), and *Restore from backup* to roll back/migrate.

## Before going live
- Change the admin password in **Admin → Settings → Security** (banner warns while `12345` is in use).
- Set a strong `SESSION_SECRET`. Set `SITE_URL`. Replace placeholder SVG garments with real photos.

## Features at a glance
- **Home rail**: hanging garments sway; hover lifts/scales one and blurs the rest; click zooms → product.
  Touch: swipe with snap. Rail products + order editable in *Site Content → Home sections*.
- **Product page**: hanger display, Front/Back 3-D flip, blurred prev/next neighbours, sizes w/ stock, size guide, sticky mobile bar.
- **Shop**: URL-synced filters (category/size/color/price/sale/stock), sort, search, skeletons, load more.
- **Checkout**: Zod validation, server-side re-pricing, coupons (WELCOME10, VESTRA20 min ৳4,000), transactional stock decrement, order snapshots.
- **Admin**: dashboard (revenue today/7d/30d, chart, top sellers, low stock), products (inline price edit, bulk price tool with preview + undo, trash 30 days, duplicate, CSV import/export), image manager (front/back/hanger/gallery, reorder, *Remove background*), orders (filters, status with stock restore, print invoice, CSV), collections & categories, messages, subscribers (CSV), coupons, **Site Content** (every registry string EN/BN, autosave, reset, live preview), navigation editor, home section drag-and-drop, journal & testimonials, **Theme** (6 presets + custom, light/dark palettes, contrast warnings, fonts, radius, effects, logos) with instant preview, media library (auto WebP + thumbnails, usage, rename), activity log, Cmd/Ctrl+K search, bilingual admin UI, maintenance mode.

### Background removal
The *Remove background* button (wand icon on product images) uses a built-in, dependency-free canvas
flood-fill that cuts out plain/studio backdrops and saves a transparent image as the **Hanger** image.
For complex photos you can swap `src/lib/bg-remove.ts` for `@imgly/background-removal` (heavier WASM model).

See **`context.md`** for architecture details aimed at developers/AI agents.
