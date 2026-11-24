import { checkPassword, createSession, rateLimit } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!rateLimit(ip)) return Response.json({ error: "tooMany" }, { status: 429 });
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !(await checkPassword(password))) return Response.json({ error: "wrongPw" }, { status: 401 });
  await createSession();
  await logActivity("login", "admin");
  return Response.json({ ok: true });
}
