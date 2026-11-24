import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { desc } from "drizzle-orm";
import { SubscribersList } from "@/components/admin/Managers";
export default async function Subs() { const rows = await db.select().from(subscribers).orderBy(desc(subscribers.createdAt)); return <SubscribersList rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />; }
