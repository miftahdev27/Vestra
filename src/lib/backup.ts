/** Backup & restore: JSON dump of every table + content/theme export + uploads folder, zipped. */
import JSZip from "jszip";
import { readdir, readFile, mkdir, writeFile, stat } from "fs/promises";
import path from "path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { UPLOAD_DIR } from "./config";
import { s3Config } from "./storage";
export const TABLES = ["categories", "collections", "products", "product_images", "product_variants", "orders", "order_items", "coupons", "messages", "subscribers", "settings", "content", "journal_posts", "testimonials", "media", "activity_log", "undo_stack"];
async function walk(dir: string): Promise<string[]> {
  try { const ents = await readdir(dir, { withFileTypes: true }); return (await Promise.all(ents.map((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])))).flat(); } catch { return []; }
}
export async function createBackup() {
  const zip = new JSZip(); const dump: Record<string, unknown[]> = {};
  for (const t of TABLES) dump[t] = (await db.execute(sql.raw(`select * from "${t}"`))).rows;
  zip.file("database.json", JSON.stringify({ version: 1, createdAt: new Date().toISOString(), tables: dump }));
  zip.file("content-theme.json", JSON.stringify({ content: dump.content, settings: dump.settings }, null, 2));
  // With object storage the image files live in the bucket, so only the DB/config snapshot is zipped.
  if (!s3Config()) {
    const root = path.resolve(UPLOAD_DIR);
    for (const f of await walk(root)) zip.file(`uploads/${path.relative(root, f).split(path.sep).join("/")}`, await readFile(f));
  } else {
    zip.file("storage.json", JSON.stringify({ storage: "s3", note: "Image files live in the object-storage bucket and are not part of this zip." }, null, 2));
  }
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
export async function restoreBackup(buf: ArrayBuffer) {
  const zip = await JSZip.loadAsync(buf);
  const dbFile = zip.file("database.json"); if (!dbFile) throw new Error("database.json missing in backup");
  const { tables } = JSON.parse(await dbFile.async("string")) as { tables: Record<string, Record<string, unknown>[]> };
  await db.transaction(async (tx) => {
    await tx.execute(sql.raw(`truncate ${TABLES.map((t) => `"${t}"`).join(", ")} restart identity`));
    for (const t of TABLES) {
      for (const row of tables[t] || []) {
        const cols = Object.keys(row);
        if (!cols.length) continue;
        const vals = cols.map((c) => { const v = row[c]; return v !== null && typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v; });
        await tx.execute(sql`insert into ${sql.raw(`"${t}"`)} (${sql.raw(cols.map((c) => `"${c}"`).join(","))}) values (${sql.join(vals.map((v) => sql`${v}`), sql`, `)})`);
      }
      const hasId = (tables[t] || [])[0] && "id" in (tables[t] || [])[0];
      if (hasId) await tx.execute(sql.raw(`select setval(pg_get_serial_sequence('"${t}"','id'), coalesce((select max(id) from "${t}"), 1))`));
    }
  });
  let files = 0; const root = path.resolve(UPLOAD_DIR);
  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir || !name.startsWith("uploads/")) continue;
    const dest = path.resolve(root, name.slice(8)); if (!dest.startsWith(root)) continue;
    await mkdir(path.dirname(dest), { recursive: true }); await writeFile(dest, await entry.async("nodebuffer")); files++;
  }
  await stat(root).catch(() => mkdir(root, { recursive: true }));
  return { tables: Object.keys(tables).length, files };
}
