import { spawn } from "node:child_process";
import path from "node:path";
import { pipelinePath, readPipelineFile, todayString } from "./lib/pipeline";

type Counts = {
  collected: number;
  verified: number;
  illustrated: number;
  inserted: number;
  skipped: number;
};

async function main(): Promise<void> {
  const date = todayString();
  const counts: Counts = { collected: 0, verified: 0, illustrated: 0, inserted: 0, skipped: 0 };

  await runStage("collect", "scripts/agents/collect.ts");
  counts.collected = (await readPipelineFile(pipelinePath("collected", date))).items.length;

  await runStage("verify", "scripts/agents/verify.ts");
  counts.verified = (await readPipelineFile(pipelinePath("verified", date))).items.length;

  await runStage("illustrate", "scripts/agents/illustrate.ts");
  const illustrated = (await readPipelineFile(pipelinePath("verified", date))).items;
  counts.illustrated = illustrated.filter((item) => item.imageUrl).length;

  const ingestOutput = await runStage("ingest", "scripts/agents/ingest.ts");
  const ingest = parseIngestReport(ingestOutput);
  counts.inserted = ingest.inserted;
  counts.skipped = ingest.skipped;

  console.log("\nDaily agent summary:");
  console.log(`Collected ${counts.collected}`);
  console.log(`Verified ${counts.verified}`);
  console.log(`Illustrated ${counts.illustrated}`);
  console.log(`Ingested ${counts.inserted}, skipped ${counts.skipped}`);
}

// Stream each stage's stdout/stderr live so long stages (collect can take 25+
// minutes) are observable in real time instead of buffered until exit.
function runStage(name: string, script: string): Promise<string> {
  console.log(`\n[${name}] start`);
  return new Promise((resolve, reject) => {
    const child = spawn(tsxBin(), [script], {
      cwd: process.cwd(),
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
      process.stdout.write(chunk);
    });
    child.stderr.on("data", (chunk) => process.stderr.write(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        console.log(`[${name}] done`);
        resolve(stdout);
      } else {
        reject(new Error(`[${name}] failed with exit code ${code ?? "unknown"}`));
      }
    });
  });
}

function tsxBin(): string {
  return path.join(process.cwd(), "node_modules", ".bin", "tsx");
}

function parseIngestReport(output: string): Pick<Counts, "inserted" | "skipped"> {
  const match = output.match(/Ingested\s+(\d+)\s+drafts,\s+skipped\s+(\d+)/);
  return {
    inserted: match ? Number(match[1]) : 0,
    skipped: match ? Number(match[2]) : 0,
  };
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
