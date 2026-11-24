import type { Metadata } from "next";
import type { Locale } from "@/lib/config";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { SplitWords, Reveal, ImageReveal } from "@/components/store/Motion";
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { locale } = await params; return pageMeta(locale, "about", "/about"); }
export default async function About({ params }: Props) {
  const { locale } = await params; const c = await getContent(locale);
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 md:px-8 md:pt-20">
      <p className="label text-muted">{c("about.eyebrow")}</p>
      <SplitWords as="h1" text={c("about.title")} className="h-1 mt-4 max-w-6xl" />
      <div className="mt-16 grid gap-10 md:grid-cols-12">
        <Reveal className="md:col-span-5 md:col-start-8"><p className="text-xl leading-relaxed md:text-2xl">{c("about.intro")}</p></Reveal>
      </div>
      <ImageReveal src={c("about.image")} alt={c("about.story.title")} className="mt-20 aspect-[16/9]" />
      <section className="mt-24 grid gap-10 md:grid-cols-12">
        <p className="label text-muted md:col-span-3">{c("about.story.title")}</p>
        <Reveal className="md:col-span-7"><p className="text-lg leading-relaxed text-muted md:text-xl">{c("about.story.body")}</p></Reveal>
      </section>
      <section className="mt-24">
        <p className="label mb-8 text-muted">{c("about.timeline.title")}</p>
        <ol className="border-t border-line">{[1, 2, 3, 4].map((n, i) => (
          <Reveal key={n} delay={i * 0.05}><li className="grid gap-2 border-b border-line py-8 md:grid-cols-12"><span className="h-2 md:col-span-3">{c(`about.t${n}.year`)}</span><span className="text-lg md:col-span-7 md:text-xl">{c(`about.t${n}.text`)}</span></li></Reveal>))}
        </ol>
      </section>
      <section className="mt-24">
        <p className="label mb-8 text-muted">{c("about.team.title")}</p>
        <div className="grid gap-6 md:grid-cols-3">{[1, 2, 3].map((n) => { const name = c(`about.m${n}.name`); return (
          <Reveal key={n}><div className="card flex aspect-[4/5] flex-col justify-between p-6"><span className="font-display text-[7rem] font-extrabold leading-none tracking-tighter text-line">{name.split(" ").map((w) => w[0]).join("")}</span><div><p className="font-display text-2xl font-bold">{name}</p><p className="label mt-1 text-muted">{c(`about.m${n}.role`)}</p></div></div></Reveal>); })}
        </div>
      </section>
      <section className="mt-24">
        <p className="label mb-8 text-muted">{c("about.values.title")}</p>
        <div className="grid gap-px bg-line md:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="bg-bg p-8"><p className="font-mono text-xs text-muted">0{n}</p><p className="mt-8 font-display text-2xl font-bold">{c(`home.values.${n}.title`)}</p><p className="mt-2 text-sm text-muted">{c(`home.values.${n}.body`)}</p></div>)}</div>
      </section>
    </div>
  );
}
