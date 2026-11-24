import type { Metadata } from "next";
import { Suspense } from "react";
import type { Locale } from "@/lib/config";
import { getAllProducts, getCategories, toCard } from "@/lib/data";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { discountPct } from "@/lib/format";
import { ShopClient } from "@/components/store/ShopClient";
import { SplitWords } from "@/components/store/Motion";

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "shop", "/shop"); }

export default async function Shop({ params, searchParams }: Props) {
  const { locale } = await params; const sp = await searchParams;
  const [all, cats, c] = await Promise.all([getAllProducts(locale), getCategories(locale), getContent(locale)]);
  const list = (k: string) => (sp[k] || "").split(",").filter(Boolean);
  let items = all.filter((p) => {
    if (sp.category && p.categorySlug !== sp.category) return false;
    if (list("size").length && !p.sizes.some((s) => list("size").includes(s.size) && s.stock > 0)) return false;
    if (list("color").length && !p.colors.some((col) => list("color").includes(col.hex.replace("#", "").toLowerCase()) || list("color").includes(col.hex.replace("#", "")))) return false;
    if (sp.max && p.price > Number(sp.max)) return false;
    if (sp.sale === "1" && !p.oldPrice) return false;
    if (sp.stock === "1" && p.totalStock <= 0) return false;
    if (sp.q && !`${p.name} ${p.nameAlt} ${p.short} ${p.categoryName}`.toLowerCase().includes(sp.q.toLowerCase())) return false;
    return true;
  });
  const sort = sp.sort || "newest";
  items = [...items].sort((a, b) => sort === "priceAsc" ? a.price - b.price : sort === "priceDesc" ? b.price - a.price : sort === "discount" ? discountPct(b.price, b.oldPrice) - discountPct(a.price, a.oldPrice) : b.createdAt.localeCompare(a.createdAt));
  const colors = [...new Map(all.flatMap((p) => p.colors).map((col) => [col.hex.toLowerCase(), col])).values()];
  const facets = { categories: cats, sizes: [...new Set(all.flatMap((p) => p.sizes.map((s) => s.size)))], colors, maxPrice: Math.ceil(Math.max(...all.map((p) => p.price), 1000) / 100) * 100 };
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 md:px-8 md:pt-20">
      <div className="mb-12 flex flex-col justify-between gap-4 border-b border-line pb-8 md:flex-row md:items-end">
        <SplitWords as="h1" text={c("shop.title")} className="h-1" />
        <p className="max-w-sm text-muted">{c("shop.sub")}</p>
      </div>
      <Suspense><ShopClient products={items.map(toCard)} facets={facets} /></Suspense>
    </div>
  );
}
