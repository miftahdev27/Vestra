// Manual seed: `npx tsx scripts/seed.ts` (only seeds when DB is empty)
import "dotenv/config";
import { ensureSeeded } from "../src/lib/seed";
ensureSeeded().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
