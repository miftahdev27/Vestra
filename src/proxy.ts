/** Locale routing (/en, /bn) + admin protection. (Next 16 "proxy", formerly middleware.) */
import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const LOCALES = ["en", "bn"];
const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me-please-32chars");
async function authed(req: NextRequest) {
  const t = req.cookies.get("vestra_admin")?.value;
  if (!t) return false;
  try { await jwtVerify(t, secret()); return true; } catch { return false; }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Admin APIs
  if (pathname.startsWith("/api/admin")) {
    if (pathname === "/api/admin/login") return NextResponse.next();
    if (!(await authed(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.next();
  }
  // Admin pages
  if (pathname.startsWith("/admin")) {
    const res = (pathname === "/admin/login") ? NextResponse.next() : (await authed(req)) ? NextResponse.next() : NextResponse.redirect(new URL("/admin/login", req.url));
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }
  if (pathname === "/" || pathname.startsWith("/api") || pathname.startsWith("/uploads") || pathname.startsWith("/garment") || pathname.includes(".")) return NextResponse.next();
  const seg = pathname.split("/")[1];
  if (LOCALES.includes(seg)) {
    const headers = new Headers(req.headers);
    headers.set("x-locale", seg);
    headers.set("x-pathname", pathname);
    const res = NextResponse.next({ request: { headers } });
    if (req.cookies.get("NEXT_LOCALE")?.value !== seg) res.cookies.set("NEXT_LOCALE", seg, { path: "/", maxAge: 31536000 });
    return res;
  }
  const loc = req.cookies.get("NEXT_LOCALE")?.value;
  const url = req.nextUrl.clone();
  url.pathname = `/${loc && LOCALES.includes(loc) ? loc : "en"}${pathname}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
