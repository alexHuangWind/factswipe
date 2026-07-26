import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import type { PipelineItem, Verdict } from "./types";

type GenImageCard = Pick<PipelineItem, "title" | "verdict" | "imageKeywords">;

const codexPath = "/Applications/Codex.app/Contents/Resources/codex";
const attemptTimeoutMs = 5 * 60 * 1000; // per attempt
const maxAttempts = 2; // 1 retry on failure
const targetBytes = 300 * 1024;
const maxBytes = 350 * 1024;

export async function genImage(card: GenImageCard, outBasePath: string): Promise<string | null> {
  const finalPath = withWebpExt(path.resolve(process.cwd(), outBasePath));
  const dir = await mkdtemp(path.join(tmpdir(), "factswipe-image-"));
  const tmpPng = path.join(dir, "image.png");

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await runCodexImage(buildPrompt(card), tmpPng);
        await writeCompressedWebp(tmpPng, finalPath);
        return publicPath(finalPath);
      } catch (error) {
        const last = attempt === maxAttempts;
        console.warn(
          `[genImage] attempt ${attempt}/${maxAttempts} failed for "${card.title}": ${errorText(error)}${last ? " — giving up" : " — retrying"}`,
        );
        if (last) return null;
      }
    }
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function buildPrompt(card: GenImageCard): string {
  const keywords = Array.isArray(card.imageKeywords) && card.imageKeywords.length > 0
    ? ` Keywords: ${card.imageKeywords.join(", ")}.`
    : "";
  return [
    `Create a 16:9 image for this FactSwipe training card: "${card.title}".${keywords}`,
    `Style: ${styleForVerdict(card.verdict)}.`,
    "No text, no words, no captions, no logos, no watermark.",
    "The image must be an illustration for media literacy training, not news evidence.",
  ].join(" ");
}

function styleForVerdict(verdict: Verdict): string {
  if (verdict === "real") {
    return "vibrant modern editorial illustration / digital art, realistic subject matter but still clearly illustrated";
  }
  return "clearly stylized FLAT illustration / paper-collage, obviously an illustration, NOT a photo";
}

function runCodexImage(prompt: string, tmpPng: string): Promise<void> {
  const instruction = `${prompt}; Save the final image to ${tmpPng}`;
  return new Promise((resolve, reject) => {
    const child = spawn(
      codexPath,
      [
        "exec",
        "--dangerously-bypass-approvals-and-sandbox",
        "--skip-git-repo-check",
        "-C",
        process.cwd(),
        instruction,
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    );

    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, attemptTimeoutMs);

    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(`codex image generation timed out after ${attemptTimeoutMs}ms`));
      else if (code !== 0) reject(new Error(`codex exited ${code}: ${stderr.slice(0, 800)}`));
      else resolve();
    });
  });
}

async function writeCompressedWebp(tmpPng: string, finalPath: string): Promise<void> {
  await assertReadable(tmpPng);
  const candidates = await Promise.all(
    [90, 86, 82, 78, 74, 70, 66, 62, 58, 54, 50, 46, 42, 38, 34, 30].map(async (quality) => {
      const buffer = await sharp(tmpPng)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality, effort: 6 })
        .toBuffer();
      return { quality, buffer, size: buffer.byteLength };
    }),
  );
  const underMax = candidates.filter((candidate) => candidate.size <= maxBytes);
  const pool = underMax.length > 0 ? underMax : candidates;
  const best = pool.sort((a, b) => Math.abs(a.size - targetBytes) - Math.abs(b.size - targetBytes))[0];
  await mkdir(path.dirname(finalPath), { recursive: true });
  await writeFile(finalPath, best.buffer);
}

async function assertReadable(filePath: string): Promise<void> {
  const info = await stat(filePath);
  if (!info.isFile() || info.size === 0) {
    throw new Error(`generated image is empty: ${filePath}`);
  }
  await sharp(filePath).metadata();
}

function withWebpExt(filePath: string): string {
  return filePath.endsWith(".webp") ? filePath : `${filePath}.webp`;
}

function publicPath(filePath: string): string | null {
  const publicDir = path.resolve(process.cwd(), "public");
  const relative = path.relative(publicDir, filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return `/${relative.split(path.sep).join("/")}`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
