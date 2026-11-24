"use client";
/** Theme editor: presets, light/dark palettes with contrast warnings, fonts, radius, effects, logos — previewed instantly in an iframe. */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, RotateCcw, Save, Loader2 } from "lucide-react";
import { useT, PageHeader, Card, Field, Toggle, ImageField, inputCls, btnGhost, btnAccent } from "./ui";
import { saveTheme, saveCustomPreset } from "@/app/admin/actions";
import { THEME_PRESETS, DEFAULT_THEME, FONT_OPTIONS, contrast, type ThemeSettings, type Palette } from "@/lib/settings-defaults";
import { themeCss } from "@/lib/theme-css";

const KEYS: [keyof Palette, string][] = [["bg", "Background"], ["surface", "Surface / cards"], ["text", "Text"], ["muted", "Muted text"], ["border", "Borders"], ["accent", "Accent"], ["accentText", "Text on accent"], ["sale", "Sale"], ["success", "Success"], ["header", "Header background"], ["footer", "Footer background"]];
const CHECKS: [keyof Palette, keyof Palette, number][] = [["text", "bg", 4.5], ["muted", "bg", 3], ["accentText", "accent", 4.5], ["text", "surface", 4.5]];

export function ThemeEditor({ initial, custom }: { initial: ThemeSettings; custom: { name: string; light: Palette; dark: Palette }[] }) {
  const { t } = useT(); const router = useRouter();
  const [th, setTh] = useState(initial);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const dirty = JSON.stringify(th) !== JSON.stringify(initial);
  // Inject the CSS straight into the same-origin preview iframe for instant feedback.
  const inject = () => { try { const d = frame.current?.contentDocument; if (!d) return; const el = d.getElementById("vestra-theme"); if (el) el.innerHTML = themeCss(th); d.documentElement.classList.toggle("dark", mode === "dark"); d.documentElement.dataset.motion = th.motion; } catch { /* noop */ } };
  useEffect(inject); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);
  const pal = th[mode];
  const setPal = (k: keyof Palette, v: string) => setTh({ ...th, preset: "custom", [mode]: { ...pal, [k]: v } });
  const presets = [...Object.entries(THEME_PRESETS).map(([k, p]) => ({ key: k, name: p.label, light: p.light, dark: p.dark })), ...custom.map((c) => ({ key: `custom:${c.name}`, ...c }))];
  return (
    <div>
      <PageHeader title={t("theme")} sub={dirty ? t("unsaved") : undefined}>
        <button className={btnGhost} onClick={() => setTh(DEFAULT_THEME)}><RotateCcw size={14} />{t("resetDefault")}</button>
        <button className={btnGhost} onClick={async () => { const n = prompt(t("savePreset")); if (!n) return; const r = await saveCustomPreset(n, th.light, th.dark); if (r.ok) { toast.success(t("saved")); router.refresh(); } else toast.error(r.error); }}><Save size={14} />{t("savePreset")}</button>
        <button disabled={busy || !dirty} className={btnAccent} onClick={async () => { setBusy(true); const r = await saveTheme(th); setBusy(false); if (r.ok) { toast.success(t("saved")); router.refresh(); frame.current?.contentWindow?.location.reload(); } else toast.error(r.error); }}>{busy && <Loader2 size={14} className="animate-spin" />}{t("save")}</button>
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-[440px_1fr]">
        <div className="space-y-6">
          <Card title={t("presets")}><div className="grid grid-cols-2 gap-2">{presets.map((p) => (
            <button key={p.key} onClick={() => setTh({ ...th, preset: p.key, light: p.light, dark: p.dark })} className={`rounded-[3px] border p-2 text-left text-xs transition ${th.preset === p.key ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink"}`}>
              <div className="mb-1.5 flex h-6 overflow-hidden rounded-[2px]">{[p.light.bg, p.light.text, p.light.accent, p.dark.bg, p.dark.accent].map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}</div>{p.name}</button>))}</div></Card>
          <Card title={mode === "light" ? t("lightColors") : t("darkColors")} actions={<div className="flex rounded-[3px] border border-line p-0.5 text-[11px]">{(["light", "dark"] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={`rounded-[2px] px-2 py-0.5 ${mode === m ? "bg-ink text-bg" : "text-muted"}`}>{t(m)}</button>)}</div>}>
            <div className="space-y-2">{KEYS.map(([k, l]) => (
              <div key={k} className="flex items-center gap-2"><input type="color" value={pal[k]} onChange={(e) => setPal(k, e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-line bg-surface" aria-label={l} /><input value={pal[k]} onChange={(e) => setPal(k, e.target.value)} className={`${inputCls} !h-8 !w-24 font-mono text-xs`} /><span className="text-xs text-muted">{l}</span></div>))}</div>
            <div className="mt-4 space-y-1">{CHECKS.map(([a, b, min]) => { const r = contrast(pal[a], pal[b]); return <p key={`${a}${b}`} className={`flex items-center gap-1.5 text-[11px] ${r < min ? "text-sale" : "text-muted"}`}>{r < min && <AlertTriangle size={11} />}{a} / {b}: <b className="font-mono">{r.toFixed(2)}:1</b>{r < min && ` — ${t("lowContrast")} (≥${min})`}</p>; })}</div>
          </Card>
          <Card title={t("fonts")}><div className="grid grid-cols-2 gap-3">
            <Field label={t("headingFont")}><select value={th.headingFont} onChange={(e) => setTh({ ...th, headingFont: e.target.value })} className={inputCls}>{FONT_OPTIONS.filter((f) => !f.bn).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select></Field>
            <Field label={t("bodyFont")}><select value={th.bodyFont} onChange={(e) => setTh({ ...th, bodyFont: e.target.value })} className={inputCls}>{FONT_OPTIONS.filter((f) => !f.bn).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select></Field>
            <Field label={t("bnFont")}><select value={th.bnFont} onChange={(e) => setTh({ ...th, bnFont: e.target.value })} className={inputCls}>{FONT_OPTIONS.filter((f) => f.bn).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select></Field>
            <Field label={`${t("fontScale")} · ${th.fontScale.toFixed(2)}`}><input type="range" min={0.85} max={1.2} step={0.01} value={th.fontScale} onChange={(e) => setTh({ ...th, fontScale: Number(e.target.value) })} className="w-full" /></Field>
            <Field label={`${t("radius")} · ${t("buttonRadius")} ${th.radiusButton}px`}><input type="range" min={0} max={24} value={th.radiusButton} onChange={(e) => setTh({ ...th, radiusButton: Number(e.target.value) })} className="w-full" /></Field>
            <Field label={`${t("radius")} · ${t("cardRadius")} ${th.radiusCard}px`}><input type="range" min={0} max={24} value={th.radiusCard} onChange={(e) => setTh({ ...th, radiusCard: Number(e.target.value) })} className="w-full" /></Field>
          </div></Card>
          <Card title={t("effects")}><div className="grid grid-cols-2 gap-3">
            <Toggle checked={th.grain} onChange={(v) => setTh({ ...th, grain: v })} label={t("grain")} /><Toggle checked={th.cursor} onChange={(v) => setTh({ ...th, cursor: v })} label={t("cursor")} />
            <Toggle checked={th.sway} onChange={(v) => setTh({ ...th, sway: v })} label={t("sway")} /><Toggle checked={th.loader} onChange={(v) => setTh({ ...th, loader: v })} label={t("loader")} />
            <Field label={t("motion")}><select value={th.motion} onChange={(e) => setTh({ ...th, motion: e.target.value as ThemeSettings["motion"] })} className={inputCls}>{(["full", "reduced", "off"] as const).map((m) => <option key={m} value={m}>{t(m)}</option>)}</select></Field>
            <Field label={t("defaultMode")}><select value={th.defaultMode} onChange={(e) => setTh({ ...th, defaultMode: e.target.value as ThemeSettings["defaultMode"] })} className={inputCls}>{(["system", "light", "dark"] as const).map((m) => <option key={m} value={m}>{t(m)}</option>)}</select></Field>
          </div></Card>
          <Card title={t("logos")}><div className="space-y-4"><ImageField label={t("logoLight")} value={th.logoLight} onChange={(v) => setTh({ ...th, logoLight: v })} /><ImageField label={t("logoDark")} value={th.logoDark} onChange={(v) => setTh({ ...th, logoDark: v })} /><ImageField label={t("favicon")} value={th.favicon} onChange={(v) => setTh({ ...th, favicon: v })} /></div></Card>
        </div>
        <div className="xl:sticky xl:top-20 xl:self-start">
          <p className="mb-2 text-xs text-muted">{t("preview")} · {t(mode)} — fonts/effects apply fully after {t("save").toLowerCase()}</p>
          <div className="h-[80vh] overflow-hidden rounded-[4px] border border-line"><iframe ref={frame} src="/en" title="Theme preview" onLoad={inject} className="h-[133.3%] w-[133.3%] origin-top-left scale-75" /></div>
        </div>
      </div>
    </div>
  );
}
