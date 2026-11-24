"use client";
import Link from "next/link";
import { useSite } from "./SiteProvider";
import { Hanger } from "./ProductCard";
/** Playful 404 — an empty hanger swinging on the rail. */
export function NotFoundView() {
  const { c, href } = useSite();
  return (
    <div className="relative mx-auto flex min-h-[75vh] max-w-[1600px] flex-col items-center justify-center px-4 py-20 text-center">
      <div className="absolute left-0 right-0 top-16 h-[6px] bg-gradient-to-b from-[#d9d9d6] via-[#8f8f8a] to-[#5d5d59]" aria-hidden />
      <div className="absolute top-[52px]" style={{ animation: "swing 2.6s ease-in-out infinite", transformOrigin: "50% 0" }}><Hanger className="w-56 text-ink" /></div>
      <p className="font-display mt-40 text-[28vw] font-extrabold leading-none tracking-tighter text-line md:text-[16rem]">404</p>
      <h1 className="h-2 -mt-6">{c("notfound.title")}</h1>
      <p className="mt-4 max-w-md text-muted">{c("notfound.body")}</p>
      <Link href={href("/")} className="btn btn-accent mt-10">{c("notfound.cta")}</Link>
    </div>
  );
}
