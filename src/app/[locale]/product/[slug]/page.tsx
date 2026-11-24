import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/config";
import { getAllProducts, toCard } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { ProductView } from "@/components/store/ProductView";
import { ProductCard } from "@/components/store/ProductCard";
import { SectionHead } from "@/components/store/HomeSections";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = (await getAllProducts(locale)).find((x) => x.slug === slug);
  if (!p) return {};
  return pageMeta(locale, "shop", `/product/${slug}`, { title: `${p.name} — VESTRA`, description: p.short, image: p.front });
}
export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  const [all, c] = await Promise.all([getAllProducts(locale), getContent(locale)]);
  const i = all.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const p = all[i];
  const prev = all[(i - 1 + all.length) % all.length], next = all[(i + 1) % all.length];
  const related = [...all.filter((x) => x.id !== p.id && x.categorySlug === p.categorySlug), ...all.filter((x) => x.id !== p.id && x.categorySlug !== p.categorySlug)].slice(0, 4);
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short, sku: p.sku, image: p.front, offers: { "@type": "Offer", priceCurrency: "BDT", price: p.price, availability: p.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } };
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-32 pt-8 md:px-8 md:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductView p={p} prev={all.length > 1 ? toCard(prev) : null} next={all.length > 2 ? toCard(next) : null} />
      <section className="mt-32"><SectionHead title={c("product.related")} link="/shop" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{related.map((r) => <ProductCard key={r.id} p={toCard(r)} />)}</div>
      </section>
    </div>
  );
}
