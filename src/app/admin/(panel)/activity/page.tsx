import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { desc } from "drizzle-orm";
import { adminT } from "@/lib/admin-server";
export default async function Activity({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  const t = await adminT(); const { entity } = await searchParams;
  const rows = (await db.select().from(activityLog).orderBy(desc(activityLog.id)).limit(300)).filter((r) => !entity || r.entity === entity);
  const entities = ["product", "order", "content", "theme", "settings", "collection", "media", "coupon", "navigation", "homepage", "admin"];
  return (
    <div>
      <h1 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("activity")}</h1>
      <div className="mb-4 flex flex-wrap gap-1 text-xs"><a href="/admin/activity" className={`rounded-[3px] border px-2 py-1 ${!entity ? "border-ink bg-ink text-bg" : "border-line"}`}>{t("all")}</a>{entities.map((e) => <a key={e} href={`/admin/activity?entity=${e}`} className={`rounded-[3px] border px-2 py-1 ${entity === e ? "border-ink bg-ink text-bg" : "border-line"}`}>{e}</a>)}</div>
      <div className="overflow-x-auto rounded-[4px] border border-line bg-surface"><table className="w-full min-w-[640px] text-sm"><thead className="border-b border-line text-left text-xs text-muted"><tr><th className="p-3">{t("when")}</th><th>{t("action")}</th><th>{t("entity")}</th><th>{t("details")}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-line last:border-0"><td className="whitespace-nowrap p-3 text-xs text-muted">{r.createdAt.toLocaleString("en-GB")}</td><td><span className="rounded-[2px] bg-line/60 px-1.5 py-0.5 font-mono text-[11px]">{r.action}</span></td><td className="text-xs">{r.entity}{r.entityId && <span className="ml-1 font-mono text-muted">#{r.entityId.slice(0, 24)}</span>}</td><td className="max-w-md truncate text-xs text-muted" title={r.details}>{r.details}</td></tr>)}</tbody></table></div>
    </div>
  );
}
