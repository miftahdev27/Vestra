/** Admin session (signed JWT in an httpOnly cookie) + password verification. Server-only. */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "vestra_admin";
const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me-please-32chars");

export async function createSession() {
  const token = await new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function verifyToken(token?: string) {
  if (!token) return false;
  try { await jwtVerify(token, secret()); return true; } catch { return false; }
}
export async function isAdmin() {
  return verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
}
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}
export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
/** DB hash overrides env ADMIN_PASSWORD (default "12345"). */
export async function checkPassword(pw: string) {
  const row = (await db.select().from(settings).where(eq(settings.key, "adminPassword")))[0];
  const hash = (row?.value as { hash?: string } | undefined)?.hash;
  if (hash) return bcrypt.compare(pw, hash);
  return pw === (process.env.ADMIN_PASSWORD || "12345");
}
export async function usingDefaultPassword() {
  const row = (await db.select().from(settings).where(eq(settings.key, "adminPassword")))[0];
  return !row && (process.env.ADMIN_PASSWORD || "12345") === "12345";
}
export async function setPassword(pw: string) {
  const hash = await bcrypt.hash(pw, 10);
  await db.insert(settings).values({ key: "adminPassword", value: { hash } }).onConflictDoUpdate({ target: settings.key, set: { value: { hash } } });
}

/* Simple in-memory rate limiter: 5 attempts/min/IP */
const hits = new Map<string, number[]>();
export function rateLimit(ip: string, max = 5, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length <= max;
}
