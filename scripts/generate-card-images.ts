import { asc, eq } from "drizzle-orm";
import path from "node:path";
import { db } from "../src/db/local";
import { cards } from "../src/db/schema";
import { genImage } from "./agents/lib/genimage";

type CardRow = typeof cards.$inferSelect;

async function main(): Promise<void> {
  const rows = await db.select().from(cards).orderBy(asc(cards.id));
  const total = rows.length;

  for (const [index, row] of rows.entries()) {
    const progress = `[${index + 1}/${total}]`;
    if (row.imageUrl.endsWith(".webp")) {
      console.log(`${progress} skip card ${row.id}: already webp`);
      continue;
    }

    console.log(`${progress} generate card ${row.id}: ${row.title}`);
    const outBasePath = path.join(process.cwd(), "public", "illustrations", `card-${row.id}`);
    const imageUrl = await genImage(toImageCard(row), outBasePath);
    if (!imageUrl) {
      console.warn(`${progress} keep original imageUrl for card ${row.id}: ${row.imageUrl}`);
      continue;
    }

    await db.update(cards).set({ imageUrl }).where(eq(cards.id, row.id)).run();
    console.log(`${progress} updated card ${row.id}: ${imageUrl}`);
  }
}

function toImageCard(row: CardRow) {
  return {
    title: row.title,
    verdict: row.verdict,
  };
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
