// Drizzle config for Docker/VPS deployments (reads DATABASE_URL from env).
import { defineConfig } from "drizzle-kit";
export default defineConfig({ dialect: "postgresql", schema: "./src/db/schema.ts", dbCredentials: { url: process.env.DATABASE_URL! } });
