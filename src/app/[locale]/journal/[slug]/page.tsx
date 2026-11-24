import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/config";
import { getJournal } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/format";
type Props = { params: Promise<{ locale: Locale; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params; const p = (await getJournal(locale)).find((x) => x.slug === slug);
  return p ? pageMeta(locale, "journal", `/journal/${slug}`, { title: `${p.title} — VESTRA Journal`, description: p.excerpt, image: p.cover }) : {};
}
export default async function Post({ params }: Props) {
  const { locale, slug } = await params; const [posts, c] = await Promise.all([getJournal(locale), getContent(locale)]);
  const p = posts.find((x) => x.slug === slug); if (!p) notFound();
  return (
    <article className="pb-24 pt-12 md:pt-20">
      <header className="mx-auto max-w-4xl px-4"><Link href={`/${locale}/journal`} className="label text-muted">← {c("journal.title")}</Link><p className="label mt-8 text-muted">{formatDate(p.date, locale)}</p><h1 className="h-1 mt-4">{p.title}</h1><p className="mt-6 text-xl text-muted">{p.excerpt}</p></header>
      <img src={p.cover} alt={p.title} className="mx-auto mt-12 aspect-[16/8] w-full max-w-[1600px] object-cover" />
      <div className="rich mx-auto mt-12 max-w-2xl px-4 text-lg" dangerouslySetInnerHTML={{ __html: p.body }} />
    </article>
  );
}
