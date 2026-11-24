"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { SocialIcon } from "./SocialIcon";
import { useSite } from "./SiteProvider";
import { subscribe } from "@/app/actions";

export function NewsletterForm({ big }: { big?: boolean }) {
  const { c } = useSite();
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();
  return (
    <form className={`flex w-full ${big ? "max-w-xl" : "max-w-sm"} items-center border-b ${big ? "border-ink" : "border-current/40"}`}
      onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await subscribe(email); if (r.ok) { toast.success(c("home.newsletter.success")); setEmail(""); } else toast.error(c("home.newsletter.error")); }); }}>
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={c("home.newsletter.placeholder")} aria-label="Email"
        className={`min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:opacity-50 ${big ? "text-xl md:text-2xl" : ""}`} />
      <button disabled={pending} className="label flex items-center gap-2 py-3 disabled:opacity-50">{c("home.newsletter.cta")} <ArrowRight size={14} /></button>
    </form>
  );
}

export function Footer() {
  const { c, href, nav, L, site, siteName } = useSite();
  const socials = [[site.social.instagram, "instagram", "Instagram"], [site.social.facebook, "facebook", "Facebook"], [site.social.tiktok, "tiktok", "TikTok"], [site.social.youtube, "youtube", "YouTube"]] as const;
  return (
    <footer className="overflow-hidden bg-footer text-footer-ink">
      <div className="mx-auto max-w-[1600px] px-4 pb-8 pt-20 md:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="label opacity-60">{c("footer.newsletter")}</p>
            <p className="mt-3 max-w-sm text-sm opacity-70">{c("footer.blurb")}</p>
            <div className="mt-6"><NewsletterForm /></div>
          </div>
          {[[c("footer.shop"), nav.footerShop], [c("footer.help"), nav.footerHelp]].map(([title, links]) => (
            <div key={title as string} className="md:col-span-2">
              <p className="label opacity-60">{title as string}</p>
              <ul className="mt-4 space-y-2 text-sm">{(links as typeof nav.footerShop).map((l) => <li key={l.href}><Link href={href(l.href)} className="opacity-80 hover:opacity-100 hover:underline">{L(l.labelEn, l.labelBn)}</Link></li>)}</ul>
            </div>
          ))}
          <div className="md:col-span-3">
            <p className="label opacity-60">{c("footer.follow")}</p>
            <div className="mt-4 flex gap-3">{socials.filter(([u]) => u).map(([u, icon, n]) => <a key={n} href={u} target="_blank" rel="noreferrer" aria-label={n} className="flex h-10 w-10 items-center justify-center rounded-full border border-current/25 transition hover:bg-accent hover:text-accent-ink"><SocialIcon name={icon} /></a>)}</div>
            <p className="label mt-8 opacity-60">{c("footer.payments")}</p>
            <div className="mt-3 flex flex-wrap gap-2 font-mono text-[10px] font-semibold">
              <span className="rounded-sm bg-[#E2136E] px-2 py-1 text-white">bKash</span><span className="rounded-sm bg-[#F6921E] px-2 py-1 text-white">Nagad</span>
              <span className="rounded-sm bg-white px-2 py-1 italic text-[#1A1F71]">VISA</span><span className="rounded-sm border border-current/30 px-2 py-1">COD</span>
            </div>
          </div>
        </div>
        <p className="pointer-events-none mt-16 select-none whitespace-nowrap font-display text-[18vw] font-extrabold leading-[.8] tracking-tighter opacity-[.07] md:text-[22vw]" aria-hidden>{siteName}</p>
        <div className="mt-6 flex flex-col justify-between gap-2 border-t border-current/15 pt-6 text-xs opacity-60 md:flex-row">
          <p>© {new Date().getFullYear()} {siteName}. {c("footer.rights")}</p>
          <p className="label">{L(site.taglineEn, site.taglineBn)}</p>
        </div>
      </div>
    </footer>
  );
}
