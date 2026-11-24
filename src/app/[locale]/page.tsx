import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Gem, Truck, RotateCcw, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/config";
import { getSettings, getContent } from "@/lib/content";
import { getAllProducts, getCategories, getTestimonials, getProductsByIds, toCard } from "@/lib/data";
import { pageMeta } from "@/lib/seo";
import { HangerRail } from "@/components/store/HangerRail";
import { Marquee, ImageReveal, Reveal, SplitWords } from "@/components/store/Motion";
import { SectionHead, Scroller, CategoryTiles, LookbookTeaser, Testimonials, Gallery } from "@/components/store/HomeSections";
import { ProductCard } from "@/components/store/ProductCard";
import { NewsletterForm } from "@/components/store/Footer";

type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "home", ""); }

export default async function Home({ params }: Props) {
  const { locale } = await params;
  const [{ home, site }, c, all, cats, testimonials] = await Promise.all([getSettings(), getContent(locale), getAllProducts(locale), getCategories(locale), getTestimonials(locale)]);
  const rail = (home.railProductIds.length ? await getProductsByIds(home.railProductIds, locale) : all.filter((p) => p.featured))        .slice(0, 6).map(toCard);
  const L = (p: string) => `/${locale}${p}`;
  const siteName = locale === "bn" ? site.siteNameBn || site.siteNameEn : site.siteNameEn;
  const icons = [Gem, Truck, RotateCcw, ShieldCheck];

  const sections: Record<string, React.ReactNode> = {
    rail: (
      <section className="relative overflow-hidden pt-12 md:pt-16" aria-label="Featured rail">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center px-4 text-center md:px-8">
          <SplitWords as="h1" text={(locale === "bn" ? site.taglineBn : site.taglineEn) || siteName} className="max-w-2xl font-display text-[clamp(1.6rem,3.2vw,2.5rem)] font-bold leading-tight" />
          <span className="mt-7 h-px w-16 bg-line" aria-hidden />
        </div>
        <div className="mx-auto mt-10 max-w-[1480px] px-4 md:mt-14 md:px-8"><HangerRail products={rail} /></div>
      </section>
    ),
    marquee: <section className="mt-16 border-y border-line bg-accent py-4 text-accent-ink"><Marquee text={c("home.marquee")} className="font-display text-2xl font-bold tracking-tight md:text-4xl" /></section>,
    newArrivals: (
      <section className="mx-auto max-w-[1600px] px-4 py-24 md:px-8 md:py-32">
        <SectionHead eyebrow={c("home.new.eyebrow")} title={c("home.new.title")} link="/shop?sort=newest" />
        <Scroller products={all.filter((p) => p.isNew).map(toCard)} />
      </section>
    ),
    editorial: (
      <section className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="relative md:grid md:grid-cols-12 md:items-center">
          <ImageReveal src={c("home.editorial.image")} alt={c("home.editorial.title")} className="aspect-[4/5] md:col-span-8 md:col-start-1 md:row-start-1 md:aspect-[16/11]" />
          <div className="card mt-8 p-7 md:relative md:z-10 md:col-span-5 md:col-start-8 md:row-start-1 md:-ml-12 md:mt-0 md:p-10">
            <p className="label text-muted">{c("home.editorial.eyebrow")}</p>
            <SplitWords text={c("home.editorial.title")} className="h-2 mt-4" />
            <Reveal><p className="mt-5 leading-relaxed text-muted">{c("home.editorial.body")}</p></Reveal>
            <Link href={L(c("home.editorial.link"))} className="btn mt-8">{c("home.editorial.cta")} <ArrowUpRight size={14} /></Link>
          </div>
        </div>
      </section>
    ),
    categories: (
      <section className="mx-auto max-w-[1600px] px-4 py-24 md:px-8 md:py-32">
        <p className="label mb-6 text-muted">{c("home.categories.title")}</p>
        <CategoryTiles cats={cats} />
      </section>
    ),
    bestsellers: (
      <section className="mx-auto max-w-[1600px] px-4 pb-24 md:px-8 md:pb-32">
        <SectionHead eyebrow={c("home.best.eyebrow")} title={c("home.best.title")} link="/shop" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{all.filter((p) => p.bestseller).slice(0, 8).map((p) => <ProductCard key={p.id} p={toCard(p)} />)}</div>
      </section>
    ),
    lookbook: (
      <section className="mx-auto max-w-[1600px] px-4 py-12 md:px-8">
        <LookbookTeaser images={[c("home.lookbook.img1"), c("home.lookbook.img2"), c("home.lookbook.img3")]} eyebrow={c("home.lookbook.eyebrow")} title={c("home.lookbook.title")} body={c("home.lookbook.body")} cta={c("home.lookbook.cta")} />
      </section>
    ),
    values: (
      <section className="border-y border-line">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 md:grid-cols-4">
          {[1, 2, 3, 4].map((n, i) => { const Icon = icons[i]; return (
            <Reveal key={n} delay={i * 0.08} className={`p-6 md:p-10 ${i % 2 ? "" : "border-r"} ${i < 2 ? "border-b md:border-b-0" : ""} border-line md:border-r md:last:border-r-0`}>
              <Icon size={22} strokeWidth={1.4} /><p className="mt-6 font-display text-lg font-bold">{c(`home.values.${n}.title`)}</p><p className="mt-1 text-sm text-muted">{c(`home.values.${n}.body`)}</p>
            </Reveal>); })}
        </div>
      </section>
    ),
    gallery: (
      <section className="py-24 md:py-32">
        <p className="label mx-auto mb-8 max-w-[1600px] px-4 text-muted md:px-8">{c("home.gallery.title")}</p>
        <Gallery images={[c("home.lookbook.img1"), all[0]?.front, c("home.editorial.image"), all[4]?.front, c("home.lookbook.img2"), all[2]?.front, c("home.lookbook.img3"), "/images/about.jpg"].filter(Boolean) as string[]} />
      </section>
    ),
    testimonials: (
      <section className="mx-auto max-w-[1600px] px-4 pb-24 md:px-8 md:pb-32">
        <p className="label mb-10 text-center text-muted">{c("home.testimonials.title")}</p>
        <Testimonials items={testimonials} />
      </section>
    ),
    newsletter: (
      <section className="mx-auto max-w-[1600px] px-4 pb-24 md:px-8 md:pb-32">
        <div className="card flex flex-col items-start gap-8 p-8 md:flex-row md:items-end md:justify-between md:p-16">
          <div className="max-w-xl"><SplitWords text={c("home.newsletter.title")} className="h-2" /><p className="mt-4 text-muted">{c("home.newsletter.body")}</p></div>
          <NewsletterForm big />
        </div>
      </section>
    ),
  };
  return <>{home.sections.filter((s) => s.visible && sections[s.id]).map((s) => <div key={s.id}>{sections[s.id]}</div>)}</>;
}
