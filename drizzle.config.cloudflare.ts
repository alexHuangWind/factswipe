import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "sqlite",
  driver: "d1-http",
  dbCredentials: {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID ?? "PLACEHOLDER_ACCOUNT_ID",
    databaseId: process.env.CLOUDFLARE_D1_DATABASE_ID ?? "PLACEHOLDER_D1_ID",
    token: process.env.CLOUDFLARE_D1_TOKEN ?? "PLACEHOLDER_D1_TOKEN",
  },
});
