"use client";
/** Contact form, cart page, checkout form, lookbook scroll scene. */
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Loader2, Tag, X } from "lucide-react";
import { useCart, cartSubtotal, couponDiscount } from "@/store/cart";
import { sendMessage, applyCoupon, placeOrder } from "@/app/actions";
import { useSite } from "./SiteProvider";
import { QtyControl } from "./CartDrawer";

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label className="block"><span className="label mb-2 block text-muted">{label}</span>{children}{error && <span className="mt-1 block text-xs text-sale">{error}</span>}</label>
);

export function ContactForm() {
  const { c } = useSite();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  if (done) return <div className="card p-10 text-center"><p className="font-display text-2xl font-bold">{c("contact.success")}</p></div>;
  return (
    <form className="grid gap-5 md:grid-cols-2" onSubmit={(e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      start(async () => { const r = await sendMessage({ name: String(f.get("name")), email: String(f.get("email")), phone: String(f.get("phone")), subject: String(f.get("subject")), body: String(f.get("body")) });
        if (r.ok) { setDone(true); toast.success(c("contact.success")); } else toast.error(r.error || "Error"); });
    }}>
      <Field label={c("contact.name")}><input name="name" required minLength={2} className="input" /></Field>
      <Field label={c("contact.email")}><input name="email" type="email" required className="input" /></Field>
      <Field label={c("contact.phone")}><input name="phone" className="input" /></Field>
      <Field label={c("contact.subject")}><input name="subject" className="input" /></Field>
      <div className="md:col-span-2"><Field label={c("contact.message")}><textarea name="body" required minLength={5} rows={6} className="input" /></Field></div>
      <div><button disabled={pending} className="btn btn-accent">{pending && <Loader2 size={14} className="animate-spin" />}{c("contact.send")}</button></div>
    </form>
  );
}

function useTotals(method: "inside" | "outside" = "inside") {
  const { site } = useSite();
  const { items, coupon } = useCart();
  const subtotal = cartSubtotal(items);
  const discount = couponDiscount(coupon, subtotal);
  const delivery = items.length === 0 ? 0 : subtotal - discount >= site.freeThreshold ? 0 : method === "inside" ? site.deliveryInside : site.deliveryOutside;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

function Summary({ method, children }: { method?: "inside" | "outside"; children?: React.ReactNode }) {
  const { c, price } = useSite();
  const { coupon, setCoupon } = useCart();
  const t = useTotals(method);
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  const apply = () => {
    const value = code.trim();
    if (!value || pending) return;
    start(async () => {
      const r = await applyCoupon(value, t.subtotal);
      if (r.ok) { setCoupon(r.coupon); toast.success(c("cart.couponApplied")); } else toast.error(c("cart.couponInvalid"));
    });
  };
  return (
    <div className="card space-y-4 p-6 lg:sticky lg:top-28">
      <p className="font-display text-xl font-bold">{c("cart.summary")}</p>
      {coupon ? (
        <div className="flex items-center justify-between bg-accent/30 px-3 py-2 text-sm"><span className="flex items-center gap-2 font-mono"><Tag size={14} />{coupon.code}</span><button type="button" onClick={() => setCoupon(null)} aria-label={c("common.remove")}><X size={14} /></button></div>
      ) : (
        <div className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} placeholder={c("cart.coupon")} className="input !h-11 font-mono" aria-label={c("cart.coupon")} />
          <button type="button" onClick={apply} disabled={pending || !code} className="btn btn-ghost !h-11">{c("cart.apply")}</button>
        </div>
      )}
      <dl className="space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-muted">{c("common.subtotal")}</dt><dd className="font-mono">{price(t.subtotal)}</dd></div>
        {t.discount > 0 && <div className="flex justify-between text-success"><dt>{c("common.discount")}</dt><dd className="font-mono">−{price(t.discount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-muted">{c("common.delivery")}</dt><dd className="font-mono">{t.delivery === 0 ? c("common.free") : price(t.delivery)}</dd></div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>{c("common.total")}</dt><dd className="font-mono">{price(t.total)}</dd></div>
      </dl>
      <p className="label text-muted">{c("cart.estimate")}</p>
      {children}
    </div>
  );
}

export function CartPage() {
  const { c, href, price } = useSite();
  const { items, setQty, remove } = useCart();
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  if (!m) return <div className="h-96 animate-pulse bg-line/30" />;
  if (!items.length) return <div className="py-24 text-center"><p className="text-muted">{c("common.emptyCart")}</p><Link href={href("/shop")} className="btn mt-8">{c("common.continue")}</Link></div>;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <ul className="border-t border-line">{items.map((it) => (
        <li key={it.key} className="flex gap-5 border-b border-line py-6">
          <Link href={href(`/product/${it.slug}`)} className="h-36 w-28 shrink-0 bg-surface p-2 md:h-44 md:w-36"><img src={it.image} alt={it.name} className="h-full w-full object-contain" /></Link>
          <div className="flex flex-1 flex-col">
            <div className="flex justify-between gap-4"><Link href={href(`/product/${it.slug}`)} className="font-display text-lg font-bold md:text-xl">{it.name}</Link><p className="font-mono">{price(it.price * it.qty)}</p></div>
            <p className="label mt-1 text-muted">{c("common.size")}: {it.size}{it.color && ` · ${c("common.color")}: ${it.color}`}</p>
            <p className="mt-1 font-mono text-xs text-muted">{price(it.price)} × {it.qty}</p>
            <div className="mt-auto flex items-center justify-between pt-4"><QtyControl value={it.qty} max={it.max} onChange={(n) => setQty(it.key, n)} /><button onClick={() => remove(it.key)} className="label text-muted underline hover:text-sale">{c("common.remove")}</button></div>
          </div>
        </li>))}
      </ul>
      <Summary><Link href={href("/checkout")} className="btn btn-accent w-full">{c("common.checkout")}</Link></Summary>
    </div>
  );
}

const DIVISIONS = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
const DIVISIONS_BN = ["ঢাকা", "চট্টগ্রাম", "রাজশাহী", "খুলনা", "বরিশাল", "সিলেট", "রংপুর", "ময়মনসিংহ"];
export function CheckoutForm() {
  const { c, href, locale, site } = useSite();
  const router = useRouter();
  const { items, coupon, clear } = useCart();
  const methods = site.payments.filter((m) => m.enabled);
  const [m, setM] = useState(false);
  const [method, setMethod] = useState<"inside" | "outside">("inside");
  const [pay, setPay] = useState(methods[0]?.id || "cod");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  useEffect(() => setM(true), []);
  if (!m) return <div className="h-96 animate-pulse bg-line/30" />;
  if (!items.length) return <div className="py-24 text-center"><p className="text-muted">{c("common.emptyCart")}</p><Link href={href("/shop")} className="btn mt-8">{c("common.continue")}</Link></div>;
  const req = z.string().trim().min(2, c("checkout.required"));
  const schema = z.object({ name: req, phone: z.string().trim().regex(/^(\+?88)?01[3-9]\d{8}$/, c("checkout.invalidPhone")), email: z.string().trim().email().or(z.literal("")), division: req, district: req, area: req, address: z.string().trim().min(4, c("checkout.required")), notes: z.string() });
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const r = schema.safeParse(f);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); toast.error(c("checkout.required")); return; }
    setErrors({});
    start(async () => {
      const res = await placeOrder({ ...r.data, deliveryMethod: method, paymentMethod: pay, coupon: coupon?.code || "", locale, items: items.map((i) => ({ productId: i.productId, size: i.size, color: i.color, qty: i.qty })) });
      if (res.ok) { clear(); router.push(href(`/order/${res.orderNumber}?k=${res.phoneLast4}`)); } else toast.error(res.error);
    });
  };
  const radio = (on: boolean) => `flex cursor-pointer items-center justify-between border p-4 transition ${on ? "border-ink bg-surface" : "border-line hover:border-muted"}`;
  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_380px]" noValidate>
      <div className="space-y-12">
        <fieldset className="grid gap-5 md:grid-cols-2"><legend className="font-display mb-5 text-2xl font-bold">{c("checkout.contact")}</legend>
          <Field label={c("checkout.name")} error={errors.name}><input name="name" autoComplete="name" className="input" /></Field>
          <Field label={c("checkout.phone")} error={errors.phone}><input name="phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="input font-mono" /></Field>
          <div className="md:col-span-2"><Field label={c("checkout.email")} error={errors.email}><input name="email" type="email" autoComplete="email" className="input" /></Field></div>
        </fieldset>
        <fieldset className="grid gap-5 md:grid-cols-3"><legend className="font-display mb-5 text-2xl font-bold">{c("checkout.address")}</legend>
          <Field label={c("checkout.division")} error={errors.division}><select name="division" className="input" defaultValue="Dhaka" onChange={(e) => setMethod(e.target.value === "Dhaka" ? "inside" : "outside")}>{DIVISIONS.map((d, i) => <option key={d} value={d}>{locale === "bn" ? DIVISIONS_BN[i] : d}</option>)}</select></Field>
          <Field label={c("checkout.district")} error={errors.district}><input name="district" className="input" defaultValue="Dhaka" /></Field>
          <Field label={c("checkout.area")} error={errors.area}><input name="area" className="input" /></Field>
          <div className="md:col-span-3"><Field label={c("checkout.line")} error={errors.address}><input name="address" autoComplete="street-address" className="input" /></Field></div>
        </fieldset>
        <fieldset><legend className="font-display mb-5 text-2xl font-bold">{c("checkout.method")}</legend>
          <div className="grid gap-3 md:grid-cols-2">{(["inside", "outside"] as const).map((k) => <label key={k} className={radio(method === k)}><span className="flex items-center gap-3"><input type="radio" name="dm" checked={method === k} onChange={() => setMethod(k)} className="accent-[var(--text)]" />{c(`checkout.${k}`)}</span></label>)}</div>
        </fieldset>
        <fieldset><legend className="font-display mb-5 text-2xl font-bold">{c("checkout.payment")}</legend>
          <div className="grid gap-3">{methods.map((m) => {
            const label = locale === "bn" ? m.labelBn || m.labelEn : m.labelEn;
            const active = pay === m.id;
            return (
              <label key={m.id} className={radio(active)}>
                <span className="flex items-center gap-3"><input type="radio" name="pm" checked={active} onChange={() => setPay(m.id)} className="accent-[var(--text)]" />{label}</span>
                {m.kind === "manual" && m.number && <span className="font-mono text-xs text-muted">{m.number}</span>}
              </label>
            );
          })}</div>
          {(() => {
            const m = methods.find((x) => x.id === pay);
            if (!m || m.kind !== "manual") return null;
            const note = locale === "bn" ? m.instructionsBn || m.instructionsEn : m.instructionsEn;
            return <div className="mt-3 space-y-1 text-xs text-muted">{m.number && <p className="font-mono text-ink">{m.number}</p>}{note && <p>{note}</p>}<p>{c("checkout.demo")}</p></div>;
          })()}
        </fieldset>
        <Field label={c("checkout.notes")}><textarea name="notes" rows={3} className="input" /></Field>
      </div>
      <Summary method={method}><button disabled={pending} className="btn btn-accent w-full">{pending ? <><Loader2 size={14} className="animate-spin" />{c("checkout.placing")}</> : c("checkout.place")}</button></Summary>
    </form>
  );
}

export function LookbookScenes({ chapters }: { chapters: { title: string; body: string; image: string }[] }) {
  const { motionOK } = useSite();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!motionOK) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".lb-scene").forEach((el) => {
        const img = el.querySelector(".lb-img"), txt = el.querySelector(".lb-txt");
        gsap.fromTo(img, { scale: 1.35, clipPath: "inset(18% 12% 18% 12%)" }, { scale: 1, clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: true } });
        gsap.fromTo(txt, { y: 120, opacity: 0 }, { y: 0, opacity: 1, scrollTrigger: { trigger: el, start: "top 40%", end: "top top", scrub: true } });
      });
    }, root);
    return () => ctx.revert();
  }, [motionOK]);
  return (
    <div ref={root}>
      {chapters.map((ch, i) => (
        <section key={i} className="lb-scene relative h-[100svh] overflow-hidden">
          <img src={ch.image} alt={ch.title} className="lb-img absolute inset-0 h-full w-full object-cover" loading={i ? "lazy" : "eager"} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="lb-txt absolute bottom-10 left-4 right-4 max-w-2xl text-white md:bottom-16 md:left-12">
            <p className="label opacity-70">0{i + 1} / 0{chapters.length}</p>
            <h2 className="h-1 mt-3">{ch.title}</h2>
            <p className="mt-4 max-w-md text-white/80">{ch.body}</p>
          </div>
        </section>
      ))}
    </div>
  );
}
