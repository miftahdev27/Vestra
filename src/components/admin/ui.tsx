"use client";
/** Admin UI kit: i18n context, fields, toggles, bilingual input, confirm dialog, image picker/uploader. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";
import { ADMIN_DICT, type AdminKey } from "@/lib/admin-i18n";

type Lang = "en" | "bn";
const Ctx = createContext<{ lang: Lang; t: (k: AdminKey) => string }>({ lang: "en", t: (k) => ADMIN_DICT.en[k] });
export function AdminI18n({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Ctx.Provider value={{ lang, t: (k) => ADMIN_DICT[lang][k] || ADMIN_DICT.en[k] || k }}>{children}</Ctx.Provider>;
}
export const useT = () => useContext(Ctx);

export function PageHeader({ title, children, sub }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={`block ${className || ""}`}><span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}</label>;
}
export const inputCls = "w-full h-10 rounded-[3px] border border-line bg-surface px-3 text-sm text-ink outline-none transition focus:border-ink";
export const btn = "inline-flex h-9 items-center justify-center gap-2 rounded-[3px] px-3.5 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed";
export const btnPrimary = `${btn} bg-ink text-bg hover:opacity-90`;
export const btnAccent = `${btn} bg-accent text-accent-ink hover:brightness-95`;
export const btnGhost = `${btn} border border-line hover:border-ink`;
export const btnDanger = `${btn} bg-sale text-white hover:opacity-90`;

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-accent" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-ink transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </button>{label}
    </label>
  );
}
export function Card({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-[4px] border border-line bg-surface ${className || ""}`}>
      {title && <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="text-sm font-semibold">{title}</h2>{actions}</div>}
      <div className="p-5">{children}</div>
    </section>
  );
}
/** Two-language input with EN / বাংলা tabs. Bangla falls back to English on the storefront. */
export function BiInput({ label, en, bn, onChange, multiline, rows = 3, html }: { label: string; en: string; bn: string; onChange: (en: string, bn: string) => void; multiline?: boolean; rows?: number; html?: boolean }) {
  const { t } = useT();
  const [tab, setTab] = useState<"en" | "bn">("en");
  const v = tab === "en" ? en : bn;
  const set = (x: string) => (tab === "en" ? onChange(x, bn) : onChange(en, x));
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}{html && <span className="ml-2 font-mono text-[10px]">HTML</span>}</span>
        <div className="flex rounded-[3px] border border-line p-0.5 text-[11px]">
          {(["en", "bn"] as const).map((l) => <button type="button" key={l} onClick={() => setTab(l)} className={`rounded-[2px] px-2 py-0.5 ${tab === l ? "bg-ink text-bg" : "text-muted"}`}>{l === "en" ? t("english") : t("bangla")}{l === "bn" && !bn && en && <span className="ml-1 text-sale">•</span>}</button>)}
        </div>
      </div>
      {multiline ? <textarea rows={rows} value={v} onChange={(e) => set(e.target.value)} placeholder={tab === "bn" ? en : ""} className={`${inputCls} h-auto py-2 ${html ? "font-mono text-xs" : ""}`} lang={tab} />
        : <input value={v} onChange={(e) => set(e.target.value)} placeholder={tab === "bn" ? en : ""} className={inputCls} lang={tab} />}
    </div>
  );
}

/** Promise-based confirm dialog: const ok = await confirm({ title, body, danger }) */
type ConfirmOpts = { title: string; body?: string; danger?: boolean; confirmLabel?: string };
let opener: ((o: ConfirmOpts) => Promise<boolean>) | null = null;
export const confirmDialog = (o: ConfirmOpts) => (opener ? opener(o) : Promise.resolve(window.confirm(o.title)));
export function ConfirmHost() {
  const { t } = useT();
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  useEffect(() => { opener = (o) => new Promise((resolve) => setState({ ...o, resolve })); return () => { opener = null; }; }, []);
  if (!state) return null;
  const close = (v: boolean) => { state.resolve(v); setState(null); };
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4" onClick={() => close(false)}>
      <div role="alertdialog" className="w-full max-w-sm rounded-[4px] border border-line bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-semibold">{state.title}</h2>{state.body && <p className="mt-2 text-sm text-muted">{state.body}</p>}
        <div className="mt-6 flex justify-end gap-2"><button autoFocus className={btnGhost} onClick={() => close(false)}>{t("cancel")}</button><button className={state.danger ? btnDanger : btnPrimary} onClick={() => close(true)}>{state.confirmLabel || t("confirm")}</button></div>
      </div>
    </div>, document.body);
}

/** A serverless request body is capped (4.5 MB on Vercel), so big phone photos are shrunk here. */
const UPLOAD_MAX_BYTES = 3.5 * 1024 * 1024;

/** Browser-side downscale to 2000px WebP for images too large for one upload request. */
async function fitForUpload(file: File): Promise<File> {
  if (file.size <= UPLOAD_MAX_BYTES || typeof document === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export async function uploadFiles(files: File[]): Promise<{ url: string; thumb: string; name: string }[]> {
  const ok = files.filter((f) => { if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { toast.error(`${f.name}: JPG, PNG or WebP only`); return false; } if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name}: max 5 MB`); return false; } return true; });
  if (!ok.length) return [];
  const saved: { url: string; thumb: string; name: string }[] = [];
  // One request per image: a batch of photos would otherwise exceed the request body limit and the
  // host would reject the whole thing (what showed up as an error while uploading from the admin panel).
  for (const file of ok) {
    const fd = new FormData();
    fd.append("files", await fitForUpload(file));
    // Never fail silently: an expired session, an oversized request or an image sharp cannot decode
    // must say so — otherwise the upload just looks like it vanished.
    let json: { files?: { url: string; thumb: string; name: string }[]; errors?: string[]; error?: string };
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      json = await res.json().catch(() => ({ error: `Upload failed (${res.status})` }));
      if (!res.ok && !json.errors?.length && !json.files?.length) json.error ||= `Upload failed (${res.status})`;
    } catch { json = { error: "Upload failed — check your connection" }; }
    if (json.error) { toast.error(json.error); continue; }
    (json.errors || []).forEach((e: string) => toast.error(e));
    saved.push(...(json.files || []));
  }
  return saved;
}
export function Dropzone({ onFiles, label, compact }: { onFiles: (f: File[]) => Promise<void> | void; label: string; compact?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (files: File[]) => { setBusy(true); try { await onFiles(files); } finally { setBusy(false); } };
  return (
    <div onClick={() => ref.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); run(Array.from(e.dataTransfer.files)); }} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && ref.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[4px] border border-dashed text-center text-xs text-muted transition ${compact ? "p-3" : "p-8"} ${over ? "border-ink bg-accent/10" : "border-line hover:border-ink"}`}>
      {busy ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}<span>{label}</span>
      <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { run(Array.from(e.target.files || [])); e.target.value = ""; }} />
    </div>
  );
}
/** Single image field: preview + upload + clear + paste URL. */
export function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { t } = useT();
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      <div className="flex gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[3px] border border-line bg-bg">{value && <img src={value} alt="" className="h-full w-full object-cover" />}
          {value && <button type="button" onClick={() => onChange("")} aria-label={t("delete")} className="absolute right-0.5 top-0.5 rounded-full bg-ink p-0.5 text-bg"><X size={10} /></button>}</div>
        <div className="flex flex-1 flex-col gap-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… or https://…" className={inputCls} />
          <Dropzone compact label={t("upload")} onFiles={async (f) => { const r = await uploadFiles(f.slice(0, 1)); if (r[0]) { onChange(r[0].url); toast.success(t("saved")); } }} />
        </div>
      </div>
    </div>
  );
}
export function Empty({ text }: { text: string }) { return <div className="rounded-[4px] border border-dashed border-line p-10 text-center text-sm text-muted">{text}</div>; }
export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "accent" | "sale" | "success" | "ink" }) {
  const c = { muted: "bg-line/60 text-ink", accent: "bg-accent text-accent-ink", sale: "bg-sale/15 text-sale", success: "bg-success/15 text-success", ink: "bg-ink text-bg" }[tone];
  return <span className={`inline-flex items-center rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium ${c}`}>{children}</span>;
}
export const STATUS_TONE: Record<string, "muted" | "accent" | "sale" | "success" | "ink"> = { pending: "accent", confirmed: "ink", shipped: "muted", delivered: "success", cancelled: "sale" };
