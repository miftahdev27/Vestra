import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/config";
import { getCollections, getAllProducts } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { SplitWords, ImageReveal } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "collections", "/collections"); }
export default async function Collections({ params }: Props) {
  const { locale } = await params;
  const [cols, all, c] = await Promise.all([getCollections(locale), getAllProducts(locale), getContent(locale)]);
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 md:px-8 md:pt-20">
      <p className="label text-muted">{c("collections.eyebrow")}</p>
      <SplitWords as="h1" text={c("collections.title")} className="h-1 mt-3" />
      <p className="mt-4 max-w-md text-muted">{c("collections.sub")}</p>
      <div className="mt-16 grid gap-x-6 gap-y-16 md:grid-cols-2">
        {cols.map((col, i) => (
          <Link key={col.slug} href={`/${locale}/collections/${col.slug}`} className={`group block ${i % 2 ? "md:mt-32" : ""}`} data-cursor="view">
            <ImageReveal src={col.banner || "/images/editorial.jpg"} alt={col.title} className="aspect-[4/5]" imgClassName="transition duration-1000 group-hover:scale-105" />
            <div className="mt-5 flex items-start justify-between gap-4">
              <div><p className="label text-muted">0{i + 1} · {all.filter((p) => p.collectionSlug === col.slug).length} {c("collections.pieces")}</p><h2 className="h-2 mt-2">{col.title}</h2><p className="mt-2 max-w-sm text-sm text-muted">{col.desc}</p></div>
              <ArrowUpRight className="mt-6 shrink-0 transition group-hover:rotate-45" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
