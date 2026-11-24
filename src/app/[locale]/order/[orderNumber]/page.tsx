import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import type { Locale } from "@/lib/config";
import { getContent, getSettings } from "@/lib/content";
import { getOrder } from "@/lib/data";
import { formatPrice, formatDate } from "@/lib/format";
import { OrderUnlock } from "@/components/store/OrderUnlock";
export const metadata = { title: "Order confirmed — VESTRA", robots: { index: false } };
type Props = { params: Promise<{ locale: Locale; orderNumber: string }>; searchParams: Promise<{ k?: string }> };
export default async function OrderPage({ params, searchParams }: Props) {
  const { locale, orderNumber } = await params;
  const { k } = await searchParams;
  const [o, c, { site }] = await Promise.all([getOrder(orderNumber), getContent(locale), getSettings()]);
  if (!o) notFound();
  const P = (n: number) => formatPrice(n, { locale, symbol: site.currencySymbol, position: site.currencyPosition, bnDigits: site.bnDigits });
  // The URL alone must not reveal a customer's name, phone or address.
  const last4 = o.phone.replace(/\D/g, "").slice(-4);
  const unlocked = !!k && k.replace(/\D/g, "") === last4;
  if (!unlocked) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-16 md:pt-24">
        <CheckCircle2 size={44} className="text-success" strokeWidth={1.4} />
        <h1 className="h-1 mt-6">{c("order.title")}</h1>
        <OrderUnlock orderNumber={o.orderNumber} wrong={!!k} labels={{ title: c("order.unlockTitle"), body: c("order.unlockBody"), button: c("order.unlockButton"), error: c("order.unlockError") }} />
        <Link href={`/${locale}/shop`} className="btn mt-10">{c("common.continue")}</Link>
      </div>
    );
  }
  const pay = site.payments.find((m) => m.id === o.paymentMethod);
  const payLabel = pay ? (locale === "bn" ? pay.labelBn || pay.labelEn : pay.labelEn) : o.paymentMethod;
  const payNote = pay ? (locale === "bn" ? pay.instructionsBn || pay.instructionsEn : pay.instructionsEn) : "";
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-16 md:pt-24">
      <CheckCircle2 size={44} className="text-success" strokeWidth={1.4} />
      <h1 className="h-1 mt-6">{c("order.title")}</h1>
      <p className="mt-4 text-lg text-muted">{c("order.thanks")}</p>
      <div className="card mt-10 p-6 md:p-8">
        <div className="flex flex-wrap justify-between gap-4 border-b border-line pb-5">
          <div><p className="label text-muted">{c("order.number")}</p><p className="mt-1 font-mono text-xl font-semibold">{o.orderNumber}</p></div>
          <div><p className="label text-muted">{c("order.status")}</p><p className="mt-1">{c(`status.${o.status}`)}</p></div>
          <div><p className="label text-muted">{c("order.date")}</p><p className="mt-1">{formatDate(o.createdAt, locale)}</p></div>
        </div>
        <ul className="divide-y divide-line">{o.items.map((it) => <li key={it.id} className="flex items-center gap-4 py-4"><img src={it.image} alt="" className="h-16 w-14 bg-bg object-contain" /><div className="flex-1"><p className="font-medium">{it.name}</p><p className="label text-muted">{it.size} · {it.color} × {it.qty}</p></div><p className="font-mono">{P(it.price * it.qty)}</p></li>)}</ul>
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{c("common.subtotal")}</dt><dd className="font-mono">{P(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-success"><dt>{c("common.discount")} ({o.couponCode})</dt><dd className="font-mono">−{P(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">{c("common.delivery")}</dt><dd className="font-mono">{o.deliveryCharge ? P(o.deliveryCharge) : c("common.free")}</dd></div>
          <div className="flex justify-between pt-2 text-lg font-semibold"><dt>{c("common.total")}</dt><dd className="font-mono">{P(o.total)}</dd></div>
        </dl>
        <p className="mt-6 text-sm text-muted">{o.name} · {o.phone}<br />{o.address}, {o.area}, {o.district}, {o.division}</p>
        <div className="mt-6 border-t border-line pt-4 text-sm">
          <p className="label text-muted">{c("order.payment")}</p>
          <p className="mt-1 font-medium">{payLabel}</p>
          {pay?.kind === "manual" && <div className="mt-2 space-y-1 text-muted">{pay.number && <p className="font-mono text-ink">{pay.number}</p>}{payNote && <p>{payNote}</p>}</div>}
        </div>
      </div>
      <Link href={`/${locale}/shop`} className="btn mt-10">{c("common.continue")}</Link>
    </div>
  );
}
