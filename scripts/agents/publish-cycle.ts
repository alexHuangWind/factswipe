import { spawn } from "node:child_process";
import path from "node:path";

type Stage = {
  name: string;
  script: string;
  args?: string[];
  skip?: boolean;
};

const args = new Set(process.argv.slice(2));

async function main(): Promise<void> {
  const stages: Stage[] = [
    { name: "collect", script: "scripts/agents/collect.ts" },
    { name: "verify", script: "scripts/agents/verify.ts" },
    { name: "illustrate", script: "scripts/agents/illustrate.ts" },
    { name: "ingest", script: "scripts/agents/ingest.ts" },
    { name: "promote", script: "scripts/agents/promote.ts", skip: args.has("--no-promote") },
    {
      name: "sync:remote",
      script: "scripts/sync-remote-d1.ts",
      args: args.has("--dry-run-sync") ? ["--dry-run"] : [],
      skip: args.has("--no-sync"),
    },
    {
      // After promote rebalances the ratio (publish/demote), mirror statuses to
      // remote D1 so the live feed reflects the 55% target every cycle.
      name: "sync:status",
      script: "scripts/sync-status-remote.ts",
      args: args.has("--dry-run-sync") ? ["--dry-run"] : [],
      skip: args.has("--no-sync"),
    },
  ];

  for (const stage of stages) {
    if (stage.skip) {
      console.log(`[${stage.name}] skipped`);
      continue;
    }
    await runStage(stage);
  }

  console.log("Publish cycle completed.");
}

function runStage(stage: Stage): Promise<void> {
  console.log(`\n[${stage.name}] start`);
  return new Promise((resolve, reject) => {
    const child = spawn(tsxBin(), [stage.script, ...(stage.args ?? [])], {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        console.log(`[${stage.name}] done`);
        resolve();
      } else {
        reject(new Error(`[${stage.name}] failed with exit code ${code ?? "unknown"}`));
      }
    });
  });
}

function tsxBin(): string {
  return path.join(process.cwd(), "node_modules", ".bin", "tsx");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
