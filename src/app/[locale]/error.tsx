"use client";
/** Keeps a failed render (DB hiccup, bad data) from blanking the whole storefront. */
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname();
  const locale = pathname?.split("/")[1] === "bn" ? "bn" : "en";
  useEffect(() => { console.error(error); }, [error]);
  const bn = locale === "bn";
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="label text-muted">VESTRA</p>
      <h1 className="h-2 mt-4">{bn ? "কিছু একটা ভুল হয়েছে" : "Something went wrong"}</h1>
      <p className="mt-4 text-muted">{bn ? "পেজটি লোড করা যায়নি। আবার চেষ্টা করুন বা শপে ফিরে যান।" : "This page could not be loaded. Try again, or head back to the shop."}</p>
      <div className="mt-8 flex gap-3">
        <button onClick={reset} className="btn btn-accent">{bn ? "আবার চেষ্টা" : "Try again"}</button>
        <Link href={`/${locale}/shop`} className="btn btn-ghost">{bn ? "শপে যান" : "Go to shop"}</Link>
      </div>
    </div>
  );
}
