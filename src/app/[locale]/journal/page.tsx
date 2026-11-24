import Link from "next/link";
import type { Metadata } from "next";
import type { Locale } from "@/lib/config";
import { getJournal } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { SplitWords, ImageReveal } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "journal", "/journal"); }
export default async function Journal({ params }: Props) {
  const { locale } = await params; const [posts, c] = await Promise.all([getJournal(locale), getContent(locale)]);
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 md:px-8 md:pt-20">
      <SplitWords as="h1" text={c("journal.title")} className="h-1" /><p className="mt-4 text-muted">{c("journal.sub")}</p>
      <div className="mt-16 grid gap-x-6 gap-y-14 md:grid-cols-3">{posts.map((p, i) => (
        <Link key={p.slug} href={`/${locale}/journal/${p.slug}`} className={`group ${i === 0 ? "md:col-span-2" : ""}`} data-cursor="view">
          <ImageReveal src={p.cover} alt={p.title} className={i === 0 ? "aspect-[16/10]" : "aspect-[4/5]"} imgClassName="transition duration-1000 group-hover:scale-105" />
          <p className="label mt-5 text-muted">{formatDate(p.date, locale)}</p><h2 className="mt-2 font-display text-2xl font-bold leading-tight group-hover:underline md:text-3xl">{p.title}</h2><p className="mt-2 text-muted">{p.excerpt}</p>
        </Link>))}
      </div>
    </div>
  );
}
