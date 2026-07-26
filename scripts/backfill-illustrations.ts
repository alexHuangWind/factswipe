import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/db/local";
import { cards } from "../src/db/schema";
import { renderIllustrationSvg } from "./agents/lib/svg";
import type { PipelineItem } from "./agents/lib/types";

// Regenerate the SVG illustration for every card already in the local DB using
// the new topical (motif + keyword) renderer. Existing cards have no stored
// motif/keywords, so the renderer falls back to category motif + title-derived
// keywords. Writes to each card's own imageUrl path. Run, then redeploy so the
// live site picks up the new assets (D1 rows are unchanged).
async function main(): Promise<void> {
  const rows = await db
    .select({
      title: cards.title,
      summary: cards.summary,
      verdict: cards.verdict,
      category: cards.category,
      imageUrl: cards.imageUrl,
    })
    .from(cards);

  const publicDir = path.join(process.cwd(), "public");
  let written = 0;
  for (const [index, row] of rows.entries()) {
    if (!row.imageUrl.startsWith("/illustrations/")) continue;
    const item = {
      title: row.title,
      summary: row.summary,
      verdict: row.verdict,
      category: row.category,
    } as unknown as PipelineItem;
    const svg = renderIllustrationSvg(item, index);
    const filePath = path.join(publicDir, row.imageUrl);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, `${svg}\n`, "utf8");
    written += 1;
  }

  console.log(`Backfilled ${written} card illustrations (topical motif + keywords).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
