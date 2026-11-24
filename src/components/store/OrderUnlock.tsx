"use client";
/** Asks for the last 4 digits of the phone on the order before showing its personal details. */
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export function OrderUnlock({ orderNumber, wrong, labels }: { orderNumber: string; wrong: boolean; labels: { title: string; body: string; button: string; error: string } }) {
  const router = useRouter();
  const pathname = usePathname();
  const [v, setV] = useState("");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = v.replace(/\D/g, "").slice(-4);
    if (digits.length !== 4) return;
    router.replace(`${pathname}?k=${digits}`);
  };
  return (
    <div className="card mt-10 max-w-md p-6 md:p-8">
      <Lock size={22} strokeWidth={1.5} />
      <p className="mt-4 font-display text-xl font-bold">{labels.title}</p>
      <p className="mt-1 text-sm text-muted">{labels.body}</p>
      <form onSubmit={go} className="mt-5 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} inputMode="numeric" maxLength={4} placeholder="••••" aria-label={labels.title} className="input font-mono tracking-[0.4em]" />
        <button className="btn btn-accent shrink-0">{labels.button}</button>
      </form>
      {wrong && <p className="mt-2 text-xs text-sale">{labels.error}</p>}
      <p className="mt-6 font-mono text-xs text-muted">{orderNumber}</p>
    </div>
  );
}
