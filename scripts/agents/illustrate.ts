import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { genImage } from "./lib/genimage";
import { pipelinePath, readPipelineFile, todayString, writePipelineFile } from "./lib/pipeline";
import { renderIllustrationSvg } from "./lib/svg";
import type { PipelineItem } from "./lib/types";

const imageCredit = "Training illustration, not news evidence";

async function main(): Promise<void> {
  const inputFile = resolveInputFile();
  const input = await readPipelineFile(inputFile);
  const date = input.date || todayString();
  const outDir = path.join(process.cwd(), "public", "illustrations");
  await mkdir(outDir, { recursive: true });

  const illustrated: PipelineItem[] = [];
  for (const [index, item] of input.items.entries()) {
    const outBasePath = path.join(outDir, `${date}-${index + 1}`);
    const webpUrl = await genImage(item, outBasePath);
    if (webpUrl) {
      illustrated.push({
        ...item,
        imageUrl: webpUrl,
        imageCredit,
      });
      continue;
    }

    const fileName = `${date}-${index + 1}.svg`;
    const filePath = path.join(outDir, fileName);
    await writeFile(
      filePath,
      `${renderIllustrationSvg(item, index, {
        motif: item.imageMotif,
        keywords: item.imageKeywords,
      })}\n`,
      "utf8",
    );
    illustrated.push({
      ...item,
      imageUrl: `/illustrations/${fileName}`,
      imageCredit,
    });
  }

  const outputFile = await writePipelineFile("verified", date, illustrated);
  console.log(`配图 ${illustrated.length} 张 → ${outDir}`);
  console.log(`配图结果回写: ${outputFile}`);
}

function resolveInputFile(): string {
  const arg = process.argv[2];
  if (!arg) {
    return pipelinePath("verified", todayString());
  }
  if (arg.endsWith(".json")) {
    return path.resolve(process.cwd(), arg);
  }
  return pipelinePath("verified", arg);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
