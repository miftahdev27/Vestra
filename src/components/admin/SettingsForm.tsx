"use client";
/** Settings: general, commerce, contact, social, advanced (maintenance), security (password), backup & restore. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Upload, Loader2, ShieldAlert, Plus, Trash2 } from "lucide-react";
import { useT, PageHeader, Card, Field, Toggle, BiInput, inputCls, btnAccent, btnGhost, btnDanger, confirmDialog } from "./ui";
import { saveSite, changePassword } from "@/app/admin/actions";
import type { SiteSettings } from "@/lib/settings-defaults";
import type { AdminKey } from "@/lib/admin-i18n";

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const { t } = useT(); const router = useRouter();
  const [s, setS] = useState(initial); const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [restoring, setRestoring] = useState(false);
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS({ ...s, [k]: v });
  const num = (k: keyof SiteSettings, label: string) => <Field label={label}><input type="number" min={0} value={s[k] as number} onChange={(e) => set(k, Number(e.target.value) as never)} className={`${inputCls} font-mono`} /></Field>;
  return (
    <div className="pb-20">
      <PageHeader title={t("settings")}><button disabled={busy} className={btnAccent} onClick={async () => { setBusy(true); const r = await saveSite(s); setBusy(false); if (r.ok) { toast.success(t("saved")); router.refresh(); } else toast.error(r.error); }}>{busy && <Loader2 size={14} className="animate-spin" />}{t("save")}</button></PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("general")}><div className="space-y-4">
          <BiInput label={t("siteName")} en={s.siteNameEn} bn={s.siteNameBn} onChange={(en, bn) => setS({ ...s, siteNameEn: en, siteNameBn: bn })} />
          <BiInput label={t("tagline")} en={s.taglineEn} bn={s.taglineBn} onChange={(en, bn) => setS({ ...s, taglineEn: en, taglineBn: bn })} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("defaultLang")}><select value={s.defaultLocale} onChange={(e) => set("defaultLocale", e.target.value as "en" | "bn")} className={inputCls}><option value="en">English</option><option value="bn">বাংলা</option></select></Field>
            <Field label={t("orderPrefix")}><input value={s.orderPrefix} onChange={(e) => set("orderPrefix", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} className={`${inputCls} font-mono`} /></Field>
          </div>
          <Toggle checked={s.bnDigits} onChange={(v) => set("bnDigits", v)} label={t("bnDigits")} />
        </div></Card>
        <Card title={t("commerce")}><div className="grid grid-cols-2 gap-3">
          <Field label={t("currency")}><input value={s.currencySymbol} onChange={(e) => set("currencySymbol", e.target.value)} className={inputCls} /></Field>
          <Field label={t("currencyPos")}><select value={s.currencyPosition} onChange={(e) => set("currencyPosition", e.target.value as "before" | "after")} className={inputCls}><option value="before">{s.currencySymbol}2,490</option><option value="after">2,490{s.currencySymbol}</option></select></Field>
          {num("deliveryInside", t("deliveryInside"))}{num("deliveryOutside", t("deliveryOutside"))}{num("freeThreshold", t("freeThreshold"))}{num("lowStock", t("lowStockThreshold"))}
        </div></Card>
        <div className="lg:col-span-2"><Card title={t("payments")} actions={
          <button type="button" className={btnGhost} onClick={() => set("payments", [...s.payments, { id: `custom-${Date.now().toString(36)}`, labelEn: "New method", labelBn: "", kind: "manual", enabled: false, number: "", instructionsEn: "", instructionsBn: "" }])}><Plus size={14} />{t("addPayment")}</button>
        }>
          <div className="space-y-3">
            {s.payments.map((m, i) => {
              const upd = (patch: Partial<typeof m>) => set("payments", s.payments.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div key={m.id} className="space-y-3 rounded-[3px] border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Toggle checked={m.enabled} onChange={(v) => upd({ enabled: v })} label={m.labelEn || m.id} />
                    <div className="flex items-center gap-2">
                      <select value={m.kind} onChange={(e) => upd({ kind: e.target.value as "cod" | "manual" })} className={`${inputCls} !h-8 !w-auto text-xs`} aria-label={t("payment")}>
                        <option value="cod">{t("codKind")}</option><option value="manual">{t("manualKind")}</option>
                      </select>
                      <button type="button" disabled={s.payments.length <= 1} onClick={async () => { if (await confirmDialog({ title: t("delete"), body: m.labelEn, danger: true })) set("payments", s.payments.filter((_, j) => j !== i)); }} className="p-1 text-muted hover:text-sale disabled:opacity-30" aria-label={t("delete")}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <BiInput label={t("methodName")} en={m.labelEn} bn={m.labelBn} onChange={(en, bn) => upd({ labelEn: en, labelBn: bn })} />
                  {m.kind === "manual" && <>
                    <Field label={t("accountNumber")}><input value={m.number} onChange={(e) => upd({ number: e.target.value })} className={`${inputCls} font-mono`} placeholder="01XXXXXXXXX" /></Field>
                    <BiInput label={t("instructions")} en={m.instructionsEn} bn={m.instructionsBn} onChange={(en, bn) => upd({ instructionsEn: en, instructionsBn: bn })} />
                  </>}
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted">{t("paymentsHelp")}</p>
          <p className="mt-1 text-xs text-muted">{t("sslNote")}</p>
        </Card></div>
        <Card title={t("contact")}><div className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><Field label={t("email")}><input value={s.email} onChange={(e) => set("email", e.target.value)} className={inputCls} /></Field><Field label={t("phone")}><input value={s.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} /></Field></div>
          <BiInput label={t("address")} en={s.addressEn} bn={s.addressBn} onChange={(en, bn) => setS({ ...s, addressEn: en, addressBn: bn })} />
          <BiInput label={t("hours")} en={s.hoursEn} bn={s.hoursBn} onChange={(en, bn) => setS({ ...s, hoursEn: en, hoursBn: bn })} />
        </div></Card>
        <Card title={t("social")}><div className="space-y-3">{(Object.keys(s.social) as (keyof SiteSettings["social"])[]).map((k) => <Field key={k} label={k}><input value={s.social[k]} onChange={(e) => set("social", { ...s.social, [k]: e.target.value })} className={inputCls} placeholder="https://" /></Field>)}</div></Card>
        <Card title={t("advanced")}><Toggle checked={s.maintenance} onChange={(v) => set("maintenance", v)} label={t("maintenance")} />{s.maintenance && <p className="mt-2 flex items-center gap-1 text-xs text-sale"><ShieldAlert size={12} />Visitors see the “We&apos;ll be back soon” page. You (logged in) still see the site.</p>}</Card>
        <div id="security"><Card title={`${t("security")} · ${t("changePassword")}`}>
          <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const r = await changePassword(pw, pw2); if (r.ok) { toast.success(t("saved")); setPw(""); setPw2(""); router.refresh(); } else toast.error(["pwMin", "pwMatch"].includes(r.error) ? t(r.error as AdminKey) : r.error); }}>
            <Field label={t("newPassword")} hint={t("pwMin")}><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} /></Field>
            <Field label={t("confirmPassword")}><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputCls} /></Field>
            <button disabled={!pw} className={btnGhost}>{t("changePassword")}</button>
          </form></Card></div>
        <div className="lg:col-span-2"><Card title={t("backup")}>
          <div className="flex flex-wrap items-center gap-3">
            <a href="/api/admin/backup" className={btnGhost}><Download size={14} />{t("downloadBackup")} (.zip)</a>
            <label className={`${btnDanger} cursor-pointer`}>{restoring ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}{t("restoreBackup")}
              <input type="file" accept=".zip" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f || !(await confirmDialog({ title: t("restoreBackup"), body: t("restoreWarn"), danger: true }))) return; setRestoring(true); const fd = new FormData(); fd.append("file", f); const r = await fetch("/api/admin/restore", { method: "POST", body: fd }); const j = await r.json(); setRestoring(false); if (r.ok) { toast.success(`Restored ${j.tables} tables, ${j.files} files`); router.refresh(); } else toast.error(j.error); }} /></label>
            <a href="/api/admin/export?type=products" className={btnGhost}><Download size={14} />{t("products")} CSV</a>
          </div>
          <p className="mt-3 text-xs text-muted">Backup = JSON dump of every table (database.json) + content/theme export (content-theme.json) + the uploads folder. {t("restoreWarn")}</p>
        </Card></div>
      </div>
    </div>
  );
}
