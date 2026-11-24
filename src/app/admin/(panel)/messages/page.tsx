import { db } from "@/db";
import { messages } from "@/db/schema";
import { desc } from "drizzle-orm";
import { MessagesList } from "@/components/admin/Managers";
export default async function Messages() { const rows = await db.select().from(messages).orderBy(desc(messages.createdAt)); return <MessagesList rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />; }
