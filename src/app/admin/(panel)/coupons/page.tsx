import { db } from "@/db";
import { coupons } from "@/db/schema";
import { asc } from "drizzle-orm";
import { CouponsManager } from "@/components/admin/Managers";
export default async function Coupons() { const rows = await db.select().from(coupons).orderBy(asc(coupons.id)); return <CouponsManager rows={rows.map((r) => ({ ...r, expiresAt: r.expiresAt?.toISOString() || null }))} />; }
