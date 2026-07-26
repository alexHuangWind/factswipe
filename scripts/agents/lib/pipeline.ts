import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CollectedFile, PipelineItem } from "./types";

export function todayString(): string {
  return new Date().toLocaleDateString("en-CA");
}

export function pipelinePath(kind: "collected" | "verified", date: string): string {
  return path.join(process.cwd(), "data", "pipeline", `${kind}-${date}.json`);
}

export async function writePipelineFile(
  kind: "collected" | "verified",
  date: string,
  items: PipelineItem[],
): Promise<string> {
  const file = pipelinePath(kind, date);
  await mkdir(path.dirname(file), { recursive: true });
  const body: CollectedFile = {
    date,
    generatedAt: new Date().toISOString(),
    items,
  };
  await writeFile(file, `${JSON.stringify(body, null, 2)}\n`);
  return file;
}

export async function readPipelineFile(file: string): Promise<CollectedFile> {
  const content = await readFile(file, "utf8");
  const parsed = JSON.parse(content) as CollectedFile;
  if (!Array.isArray(parsed.items)) {
    throw new Error(`Invalid pipeline file: ${file}`);
  }
  return parsed;
}
