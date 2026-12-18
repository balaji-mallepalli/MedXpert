import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI only (migrations). Neon: use the direct connection here, since migrations
    // need session-level locks that its pooler doesn't support. The app itself uses
    // DATABASE_URL (pooled) via the driver adapter in src/lib/db.ts.
    url: process.env.DIRECT_DATABASE_URL || env("DATABASE_URL"),
    // Local "prisma dev" serves one database per port, so migrate dev needs
    // the separate shadow port. Unset in production (migrate deploy).
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined,
  },
});
