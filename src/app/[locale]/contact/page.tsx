import type { Metadata } from "next";
import type { Locale } from "@/lib/config";
import { getContent, getSettings } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { ContactForm } from "@/components/store/Forms";
import { Accordion } from "@/components/store/ProductView";
import { SplitWords } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "contact", "/contact"); }
export default async function Contact({ params }: Props) {
  const { locale } = await params; const [c, { site }] = await Promise.all([getContent(locale), getSettings()]);
  const L = (en: string, bn: string) => (locale === "bn" && bn ? bn : en);
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 md:px-8 md:pt-20">
      <SplitWords as="h1" text={c("contact.title")} className="h-hero" />
      <p className="mt-6 max-w-lg text-lg text-muted">{c("contact.sub")}</p>
      <div className="mt-16 grid gap-16 lg:grid-cols-[1fr_420px]">
        <ContactForm />
        <aside className="space-y-8">
          <div><p className="label text-muted">{c("contact.studio")}</p><p className="mt-2">{L(site.addressEn, site.addressBn)}</p><p className="mt-1 font-mono text-sm"><a href={`mailto:${site.email}`}>{site.email}</a> · <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></p></div>
          <div><p className="label text-muted">{c("contact.hours")}</p><p className="mt-2">{L(site.hoursEn, site.hoursBn)}</p></div>
          <div className="relative aspect-[4/3] overflow-hidden border border-line bg-surface" role="img" aria-label={c("contact.map")}>
            <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            <div className="absolute left-[10%] top-[55%] h-3 w-[80%] -rotate-12 bg-line" /><div className="absolute left-[45%] top-0 h-full w-3 rotate-6 bg-line" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"><div className="h-6 w-6 animate-bounce rounded-full border-4 border-ink bg-accent" /></div>
            <p className="label absolute bottom-3 left-3 bg-bg px-2 py-1">{c("contact.map")}</p>
          </div>
        </aside>
      </div>
      <section className="mt-24 max-w-3xl"><h2 className="h-2 mb-8">{c("contact.faq.title")}</h2><Accordion items={[1, 2, 3, 4].map((n) => ({ title: c(`faq.${n}.q`), body: c(`faq.${n}.a`) }))} /></section>
    </div>
  );
}
