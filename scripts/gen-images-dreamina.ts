import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { asc, eq } from "drizzle-orm";
import { db } from "../src/db/local";
import { cards } from "../src/db/schema";

// Dreamina(即梦) CLI backend for card illustrations.
// Replaces the Codex genImage path with `dreamina text2image`.
// Idempotent: a card whose card-<id>.webp already exists is not regenerated,
// only its DB imageUrl is reconciled — safe to re-run after a partial failure.

type CardRow = typeof cards.$inferSelect;

const DREAMINA = process.env.DREAMINA_BIN || `${process.env.HOME}/.local/bin/dreamina`;
const RATIO = "16:9";
const RESOLUTION = "2k";
const SUBMIT_POLL_SECONDS = 180;
const MAX_ATTEMPTS = 2;
const QUERY_ROUNDS = 6;
const QUERY_DELAY_MS = 5000;

const TARGET_BYTES = 300 * 1024;
const MAX_BYTES = 350 * 1024;
const WEBP_QUALITIES = [90, 86, 82, 78, 74, 70, 66, 62, 58, 54, 50, 46, 42, 38, 34, 30];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<void> {
  const onlyIds = process.argv
    .slice(2)
    .map((a) => Number.parseInt(a, 10))
    .filter((n) => Number.isFinite(n));

  const all = await db.select().from(cards).orderBy(asc(cards.id));
  const targets = all.filter((row) => {
    if (onlyIds.length > 0) return onlyIds.includes(row.id);
    return !row.imageUrl.endsWith(".webp");
  });

  console.log(`待处理 ${targets.length} 张${onlyIds.length ? ` (指定 ids: ${onlyIds.join(",")})` : " (非 webp)"}`);
  let spent = 0;
  let done = 0;
  const failures: number[] = [];

  for (const [i, row] of targets.entries()) {
    const tag = `[${i + 1}/${targets.length}] card ${row.id}`;
    const webpUrl = `/illustrations/card-${row.id}.webp`;
    const finalPath = path.join(process.cwd(), "public", "illustrations", `card-${row.id}.webp`);

    if (existsSync(finalPath)) {
      if (row.imageUrl !== webpUrl) {
        await db.update(cards).set({ imageUrl: webpUrl }).where(eq(cards.id, row.id)).run();
        console.log(`${tag}: webp 已存在，仅补 DB -> ${webpUrl}`);
      } else {
        console.log(`${tag}: 已完成，跳过`);
      }
      done += 1;
      continue;
    }

    try {
      const { imageUrl, credit } = await generate(row);
      spent += credit;
      const png = await download(imageUrl);
      await writeCompressedWebp(png, finalPath);
      await db.update(cards).set({ imageUrl: webpUrl }).where(eq(cards.id, row.id)).run();
      done += 1;
      console.log(`${tag}: ✅ ${credit} credit -> ${webpUrl}  (累计 ${spent})`);
    } catch (err) {
      failures.push(row.id);
      console.warn(`${tag}: ❌ ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.log(`\n完成 ${done}/${targets.length}，消耗 ${spent} credit。`);
  if (failures.length) console.log(`失败 ids: ${failures.join(", ")}（可重跑本脚本仅补这些）`);
}

function buildPrompt(row: CardRow): string {
  const style =
    row.verdict === "real"
      ? "vibrant modern editorial illustration / digital art, realistic subject matter but still clearly illustrated"
      : "clearly stylized FLAT illustration / paper-collage, obviously an illustration, NOT a photo";
  const context = row.summary ? ` Context: ${row.summary.slice(0, 220)}.` : "";
  return [
    `Create a ${RATIO} illustration for a media-literacy training card.`,
    `Headline: "${row.title}".${context}`,
    `Style: ${style}.`,
    "Absolutely no text, no words, no letters, no numbers, no captions, no logos, no watermark.",
    "This is a training illustration, not news evidence.",
  ].join(" ");
}

async function generate(row: CardRow): Promise<{ imageUrl: string; credit: number }> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const out = await runDreamina([
        "text2image",
        `--prompt=${buildPrompt(row)}`,
        `--ratio=${RATIO}`,
        `--resolution_type=${RESOLUTION}`,
        `--poll=${SUBMIT_POLL_SECONDS}`,
      ]);
      let parsed = parseJson(out);
      let status = parsed?.gen_status;
      const submitId = parsed?.submit_id;

      // Fallback: poll query_result if the submit hasn't resolved yet.
      for (let r = 0; status === "querying" && submitId && r < QUERY_ROUNDS; r += 1) {
        await sleep(QUERY_DELAY_MS);
        parsed = parseJson(await runDreamina(["query_result", `--submit_id=${submitId}`]));
        status = parsed?.gen_status;
      }

      if (status !== "success") {
        throw new Error(`gen_status=${status ?? "?"} ${parsed?.fail_reason ? `(${parsed.fail_reason})` : ""}`);
      }
      const imageUrl = parsed?.result_json?.images?.[0]?.image_url;
      if (!imageUrl) throw new Error("no image_url in result");
      return { imageUrl, credit: Number(parsed?.credit_count) || 0 };
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) throw err;
      console.warn(`  attempt ${attempt}/${MAX_ATTEMPTS} 失败，重试: ${err instanceof Error ? err.message : err}`);
      await sleep(2000);
    }
  }
  throw new Error("unreachable");
}

function runDreamina(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(DREAMINA, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (c) => (stdout += String(c)));
    child.stderr.on("data", (c) => (stderr += String(c)));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`dreamina exited ${code}: ${(stderr || stdout).slice(0, 300)}`));
    });
  });
}

function parseJson(text: string): any {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error(`no JSON in output: ${text.slice(0, 200)}`);
  return JSON.parse(text.slice(start, end + 1));
}

async function download(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function writeCompressedWebp(input: Buffer, finalPath: string): Promise<void> {
  const candidates = await Promise.all(
    WEBP_QUALITIES.map(async (quality) => {
      const buffer = await sharp(input).resize({ width: 1200, withoutEnlargement: true }).webp({ quality, effort: 6 }).toBuffer();
      return { quality, buffer, size: buffer.byteLength };
    }),
  );
  const under = candidates.filter((c) => c.size <= MAX_BYTES);
  const pool = under.length > 0 ? under : candidates;
  const best = pool.sort((a, b) => Math.abs(a.size - TARGET_BYTES) - Math.abs(b.size - TARGET_BYTES))[0];
  await mkdir(path.dirname(finalPath), { recursive: true });
  await writeFile(finalPath, best.buffer);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
