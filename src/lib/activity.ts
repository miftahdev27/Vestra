import { db } from "@/db";
import { activityLog } from "@/db/schema";
/** Records an admin action in the activity log (single-admin system → actor is "admin"). */
export async function logActivity(action: string, entity: string, entityId: string | number = "", details = "") {
  await db.insert(activityLog).values({ action, entity, entityId: String(entityId), details: details.slice(0, 1000) });
}
