import Link from "next/link";
export default function GlobalNotFound() {
  return <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg p-6 text-center text-ink"><p className="font-display text-[10rem] font-extrabold leading-none tracking-tighter text-line">404</p><h1 className="h-2">This hanger is empty.</h1><Link href="/" className="btn btn-accent">Back to the rail</Link></main>;
}
