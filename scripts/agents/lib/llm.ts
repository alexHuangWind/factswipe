import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const codexPath = "/Applications/Codex.app/Contents/Resources/codex";

// codex exec 即便已通过参数收到 prompt,仍会读取 stdin 直到 EOF。Node 默认会留一个
// 不关闭的 stdin 管道,导致 codex 永远停在 "Reading additional input from stdin..."。
// 用 spawn 并把 stdin 设为 'ignore'(等价 /dev/null,立即 EOF)彻底避免挂死。
function runCodex(args: string[], timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(codexPath, args, {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`codex 超时被终止 (${timeoutMs}ms)`));
      } else if (code !== 0) {
        reject(new Error(`codex 退出码 ${code}: ${stderr.slice(0, 500)}`));
      } else {
        resolve();
      }
    });
  });
}

export async function runLLM(prompt: string, schemaFile: string): Promise<any> {
  if (process.env.FACTSWIPE_MOCK_LLM === "1") {
    return mockResponse(prompt, schemaFile);
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const dir = await mkdtemp(path.join(tmpdir(), "factswipe-llm-"));
    const outFile = path.join(dir, "output.json");
    try {
      console.log(`[llm] 调用 codex (attempt ${attempt}/3)…`);
      await runCodex(
        [
          "exec",
          "--sandbox",
          "read-only",
          "--ephemeral",
          "--skip-git-repo-check",
          // 流水线改写任务不需要最高推理强度,降档显著提速
          "-c",
          'model_reasoning_effort="medium"',
          "-o",
          outFile,
          "--output-schema",
          schemaFile,
          "-C",
          process.cwd(),
          prompt,
        ],
        // 兜底超时:正常一次约 30-60 秒,5 分钟仍不返回则杀掉走重试
        5 * 60 * 1000,
      );
      console.log(`[llm] codex 返回 (attempt ${attempt})`);
      return JSON.parse(await readFile(outFile, "utf8"));
    } catch (error) {
      lastError = error;
      if (attempt === 3) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 500));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  throw lastError;
}

function mockResponse(prompt: string, schemaFile: string): any {
  if (schemaFile.includes("verify")) {
    return {
      items: extractJsonArray(prompt).map((item: any) => ({
        rawUrl: item.rawUrl,
        confidence: item.title?.includes("低置信") ? 0.62 : 0.86,
        sensitive: ["politics", "health", "finance"].includes(item.category),
        reason: "mock: 标签、来源和证据说明基本自洽。",
      })),
    };
  }

  return {
    items: extractJsonArray(prompt).map((item: any, index: number) => {
      const verdictCandidate = mockVerdict(item.sourceType, item.title);
      return {
        rawUrl: item.link,
        title: toChineseTitle(item.title),
        summary: `根据 ${item.sourceName} 的原始条目改写：${trimText(item.description || item.title, 96)}`,
        verdictCandidate,
        category: mockCategory(item.title),
        difficulty: Math.min(5, Math.max(1, 2 + (index % 3))),
        imageKeywords: mockImageKeywords(item.title),
        imageMotif: mockImageMotif(item.title),
        misleadingPoints: mockMisleadingPoint(verdictCandidate),
        tip: "核对来源域名、发布日期和正文证据，不只看标题情绪。",
        evidence: mockEvidence(item.sourceName, verdictCandidate, item.title),
      };
    }),
  };
}

function extractJsonArray(prompt: string): any[] {
  const match = prompt.match(/```json\n([\s\S]*?)\n```/);
  if (!match) {
    return [];
  }
  try {
    const parsed = JSON.parse(match[1]);
    return Array.isArray(parsed) ? parsed : parsed.items ?? [];
  } catch {
    return [];
  }
}

function mockVerdict(sourceType: string, title: string): string {
  if (sourceType === "satire") {
    return "satire";
  }
  if (sourceType === "news") {
    return "real";
  }
  return /\btrue\b|正确|真实/i.test(title) ? "real" : "fake";
}

function mockCategory(title: string): string {
  if (/AI|科技|tech|software|internet/i.test(title)) return "tech";
  if (/health|virus|vaccine|医疗|健康/i.test(title)) return "health";
  if (/money|stock|finance|经济|金融/i.test(title)) return "finance";
  if (/election|trump|biden|政治|政府/i.test(title)) return "politics";
  if (/science|space|研究|科学/i.test(title)) return "science";
  return "society";
}

function mockImageKeywords(title: string): string[] {
  if (/election|vote|trump|biden|政府|政治/i.test(title)) return ["election", "ballot box"];
  if (/health|virus|vaccine|医疗|健康/i.test(title)) return ["vaccine", "hospital"];
  if (/money|stock|finance|经济|金融/i.test(title)) return ["stock market", "chart"];
  if (/AI|tech|software|internet|科技/i.test(title)) return ["technology", "screen"];
  if (/science|space|研究|科学/i.test(title)) return ["science", "globe"];
  return ["public", "megaphone"];
}

function mockImageMotif(title: string): string {
  if (/election|vote|trump|biden|政府|政治/i.test(title)) return "ballot";
  if (/health|vaccine|医疗|健康/i.test(title)) return "vaccine";
  if (/virus/i.test(title)) return "virus";
  if (/money|stock|finance|经济|金融/i.test(title)) return "chart";
  if (/AI/i.test(title)) return "ai_chip";
  if (/tech|software|internet|科技/i.test(title)) return "screen";
  if (/space|rocket/i.test(title)) return "rocket";
  if (/science|研究|科学/i.test(title)) return "globe";
  return "megaphone";
}

function mockMisleadingPoint(verdict: string): string {
  if (verdict === "real") return "真实新闻也可能被断章取义，需看完整上下文。";
  if (verdict === "satire") return "讽刺网站的荒诞写法容易被截图后脱离语境传播。";
  return "标题可能复述了已被核查的问题说法，需看核查结论。";
}

function mockEvidence(source: string, verdict: string, title: string): string {
  if (source === "The Onion") return "讽刺来源 The Onion 发布，按来源性质标记为 satire。";
  if (source === "Snopes" || source === "PolitiFact") {
    const label = verdict === "real" ? "True" : "False";
    return `核查结论：${label}。${source} 针对「${trimText(title, 50)}」给出事实核查说明。`;
  }
  return `${source} 原始新闻条目提供报道来源，按真实新闻训练卡处理。`;
}

function toChineseTitle(title: string): string {
  return trimText(title.replace(/\s+/g, " "), 64);
}

function trimText(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
