import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/config";
import { getCollections, getAllProducts, toCard } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { ProductCard } from "@/components/store/ProductCard";
import { SplitWords } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params; const col = (await getCollections(locale)).find((x) => x.slug === slug);
  return col ? pageMeta(locale, "collections", `/collections/${slug}`, { title: `${col.title} — VESTRA`, description: col.desc, image: col.banner }) : {};
}
export default async function CollectionPage({ params }: Props) {
  const { locale, slug } = await params;
  const [cols, all, c] = await Promise.all([getCollections(locale), getAllProducts(locale), getContent(locale)]);
  const col = cols.find((x) => x.slug === slug);
  if (!col) notFound();
  const items = all.filter((p) => p.collectionSlug === slug);
  return (
    <div>
      <section className="relative flex min-h-[70svh] items-end overflow-hidden">
        <img src={col.banner || "/images/editorial.jpg"} alt={col.title} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/0" />
        <div className="relative mx-auto w-full max-w-[1600px] px-4 pb-10 pt-40 text-white md:px-8 md:pb-16">
          <p className="label opacity-70">{c("collections.title")} · {items.length} {c("collections.pieces")}</p>
          <SplitWords as="h1" text={col.title} className="h-hero mt-3 !text-[clamp(3rem,10vw,10rem)]" />
          <p className="mt-4 max-w-lg text-white/80">{col.desc}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1600px] grid-cols-2 gap-x-4 gap-y-10 px-4 py-20 md:grid-cols-4 md:gap-x-6 md:px-8">{items.map((p) => <ProductCard key={p.id} p={toCard(p)} />)}</div>
    </div>
  );
}
