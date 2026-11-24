import type { Metadata } from "next";
import type { Locale } from "@/lib/config";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { LookbookScenes } from "@/components/store/Forms";
import { SplitWords, Marquee } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "lookbook", "/lookbook"); }
export default async function Lookbook({ params }: Props) {
  const { locale } = await params; const c = await getContent(locale);
  const chapters = [1, 2, 3].map((n) => ({ title: c(`lookbook.${n}.title`), body: c(`lookbook.${n}.body`), image: c(`lookbook.${n}.image`) }));
  return (
    <div>
      <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-16 md:px-8 md:pt-24">
        <SplitWords as="h1" text={c("lookbook.title")} className="h-hero" />
        <p className="mt-8 max-w-xl text-lg text-muted">{c("lookbook.sub")}</p>
      </section>
      <LookbookScenes chapters={chapters} />
      <div className="border-y border-line py-6"><Marquee text={c("home.marquee")} className="font-display text-3xl font-bold" reverse /></div>
    </div>
  );
}
