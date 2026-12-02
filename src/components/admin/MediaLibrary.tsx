"use client";
/** Media library: drag & drop multi-upload (auto WebP + thumbnails), search, rename, copy URL, usage, delete with in-use warning. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Trash2 } from "lucide-react";
import { useT, PageHeader, Dropzone, uploadFiles, inputCls, confirmDialog, Empty } from "./ui";
/* confirmDialog is still used for the delete confirmation below. */
import { renameMedia, deleteMedia } from "@/app/admin/actions";

type M = { id: number; url: string; thumb: string; name: string; size: number; width: number; height: number; createdAt: string; usedIn: string[] };
export function MediaLibrary({ items }: { items: M[] }) {
  const { t } = useT(); const router = useRouter();
  const [q, setQ] = useState(""); const [sel, setSel] = useState<M | null>(null); const [name, setName] = useState("");
  const list = items.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title={t("media")} sub={`${items.length} files`} />
      <Dropzone label={t("dropImages")} onFiles={async (f) => { const r = await uploadFiles(f); if (r.length) { toast.success(`${r.length} ${t("upload").toLowerCase()} ✓`); router.refresh(); } }} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className={`${inputCls} my-4 max-w-xs`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {!list.length ? <Empty text={t("empty")} /> : <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">{list.map((m) => (
          <button key={m.id} onClick={() => { setSel(m); setName(m.name); }} className={`group relative aspect-square overflow-hidden rounded-[3px] border bg-bg ${sel?.id === m.id ? "border-ink ring-2 ring-ink" : "border-line"}`}>
            <img src={m.thumb || m.url} alt={m.name} loading="lazy" className="h-full w-full object-contain p-1" />
            {m.usedIn.length > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-success" title={t("usedIn")} />}
          </button>))}</div>}
        {sel && <aside className="h-fit space-y-3 rounded-[4px] border border-line bg-surface p-4 lg:sticky lg:top-20">
          <img src={sel.url} alt="" className="w-full rounded-[3px] bg-bg object-contain" />
          <input value={name} onChange={(e) => setName(e.target.value)} onBlur={async () => { if (name !== sel.name) { const r = await renameMedia(sel.id, name); r.ok ? toast.success(t("saved")) : toast.error(r.error); router.refresh(); } }} className={inputCls} aria-label={t("rename")} />
          <p className="font-mono text-[11px] text-muted">{sel.width}×{sel.height} · {(sel.size / 1024).toFixed(0)} KB · WebP</p>
          <button className="flex w-full items-center gap-2 rounded-[3px] border border-line px-3 py-2 text-left font-mono text-[11px] hover:border-ink" onClick={() => { navigator.clipboard.writeText(sel.url); toast.success(t("copied")); }}><Copy size={12} /><span className="truncate">{sel.url}</span></button>
          <div><p className="text-xs font-medium">{t("usedIn")}</p>{sel.usedIn.length ? <ul className="mt-1 space-y-0.5 text-xs text-muted">{sel.usedIn.map((u) => <li key={u}>• {u}</li>)}</ul> : <p className="text-xs text-muted">{t("notUsed")}</p>}</div>
          {sel.usedIn.length ? <p className="flex items-start gap-2 text-xs text-muted"><Trash2 size={14} className="mt-0.5 shrink-0" />{t("inUseWarn")}</p> : <button className="flex items-center gap-2 text-sm text-sale" onClick={async () => { if (!(await confirmDialog({ title: `${t("delete")} ${sel.name}?`, body: t("cannotUndo"), danger: true }))) return; const r = await deleteMedia(sel.id); if (r.ok) { toast.success(t("delete")); setSel(null); router.refresh(); } else toast.error(r.error); }}><Trash2 size={14} />{t("delete")}</button>}
        </aside>}
      </div>
    </div>
  );
}
