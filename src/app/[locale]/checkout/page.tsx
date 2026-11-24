import type { Locale } from "@/lib/config";
import { getContent } from "@/lib/content";
import { CheckoutForm } from "@/components/store/Forms";
export const metadata = { title: "Checkout — VESTRA", robots: { index: false } };
export default async function Checkout({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const c = await getContent(locale);
  return <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-12 md:px-8 md:pt-20"><h1 className="h-1 mb-12">{c("checkout.title")}</h1><CheckoutForm /></div>;
}
