"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { ADMIN_DICT } from "@/lib/admin-i18n";
/** Password-only admin login. Verification happens server-side in /api/admin/login. */
export function LoginForm({ lang, siteName }: { lang: "en" | "bn"; siteName: string }) {
  const t = ADMIN_DICT[lang];
  const router = useRouter();
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <main className="grain flex min-h-screen items-center justify-center bg-bg p-4 text-ink">
      <form className="w-full max-w-sm" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setErr("");
        const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
        if (r.ok) { router.push("/admin"); router.refresh(); } else { const j = await r.json().catch(() => ({})); setErr(j.error === "tooMany" ? t.tooMany : t.wrongPw); setBusy(false); }
      }}>
        <p className="text-center font-display text-6xl font-extrabold tracking-tighter">{siteName}</p>
        <p className="label mt-2 text-center text-muted">{t.loginTitle}</p>
        <div className="mt-10 rounded-[4px] border border-line bg-surface p-6">
          <label className="block"><span className="mb-2 flex items-center gap-2 text-xs text-muted"><Lock size={12} />{t.password}</span>
            <input type="password" autoFocus required value={pw} onChange={(e) => setPw(e.target.value)} className="input" autoComplete="current-password" /></label>
          {err && <p role="alert" className="mt-3 text-sm text-sale">{err}</p>}
          <button disabled={busy || !pw} className="btn btn-accent mt-5 w-full">{busy && <Loader2 size={14} className="animate-spin" />}{t.login}</button>
        </div>
      </form>
    </main>
  );
}
