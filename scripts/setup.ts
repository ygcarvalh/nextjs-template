import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

export const BACKENDS = ["local", "api"] as const;

export type Backend = (typeof BACKENDS)[number];

const MARKERS = [...BACKENDS, "setup"] as const;

const COMPOSITION_FILES = [
  "src/backend/index.ts",
  "src/backend/gate.ts",
  "src/backend/env.ts",
  "src/backend/seed.ts",
  "src/backend/setup-commands.ts",
  "e2e/backend/index.ts",
];

const DISCARDED_EXTRAS: Record<Backend, string[]> = {
  local: ["test/local-backend.ts", "src/backend/contract.test.ts"],
  api: ["src/backend/contract.test.ts"],
};

const VARIABLE_OF: Record<Backend, string> = {
  local: "DATABASE_PATH",
  api: "API_URL",
};

const MARKED_FILES = [
  ".env.example",
  ".gitignore",
  ".husky/pre-push",
  "README.md",
  "CONTRIBUTING.md",
  "SECURITY.md",
];

export function otherBackend(chosen: Backend): Backend {
  return chosen === "api" ? "local" : "api";
}

export function selectComposition(source: string, chosen: Backend): string {
  return source.replaceAll(`./${otherBackend(chosen)}`, `./${chosen}`);
}

export function keepOnlyBackend(source: string, chosen: Backend): string {
  let skipping = false;
  const kept: string[] = [];

  for (const line of source.split("\n")) {
    const opened = MARKERS.find((marker) => line.includes(`[${marker}:start]`));
    const closed = MARKERS.find((marker) => line.includes(`[${marker}:end]`));
    if (opened) {
      skipping = opened !== chosen;
    } else if (closed) {
      skipping = false;
    } else if (!skipping) {
      kept.push(line);
    }
  }

  return kept.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function dropEnvLine(source: string, variable: string): string {
  return source.replace(new RegExp(`^\\s+${variable}: .*\\n`, "m"), "");
}

export function dropSetupScript(manifest: string): string {
  const parsed = JSON.parse(manifest) as { scripts: Record<string, string> };
  delete parsed.scripts["backend:setup"];
  return `${JSON.stringify(parsed, null, 2)}\n`;
}

function rewrite(path: string, change: (source: string) => string): void {
  if (existsSync(path)) {
    writeFileSync(path, change(readFileSync(path, "utf8")), "utf8");
  }
}

export function applyBackend(chosen: Backend): void {
  const discarded = otherBackend(chosen);

  for (const path of COMPOSITION_FILES) {
    rewrite(path, (source) => selectComposition(source, chosen));
  }
  for (const path of MARKED_FILES) {
    rewrite(path, (source) => keepOnlyBackend(source, chosen));
  }
  rewrite("package.json", dropSetupScript);
  rewrite("vitest.config.ts", (source) =>
    dropEnvLine(source, VARIABLE_OF[discarded]).replace(', "scripts/**/*.test.ts"', ""),
  );

  rmSync(`src/backend/${discarded}`, { recursive: true, force: true });
  rmSync(`e2e/backend/${discarded}.ts`, { force: true });
  for (const path of DISCARDED_EXTRAS[discarded]) {
    rmSync(path, { force: true });
  }
  rmSync("scripts", { recursive: true, force: true });
}

function parseChoice(answer: string): Backend | null {
  const normalized = answer.trim().toLowerCase();
  if (normalized === "1" || normalized === "local") {
    return "local";
  }
  if (normalized === "2" || normalized === "api") {
    return "api";
  }
  return null;
}

async function ask(): Promise<Backend> {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = await prompt.question(
        [
          "Which backend does this project use?",
          "  1) local  SQLite in this app, no other service to run",
          "  2) api    FastAPI + PostgreSQL in containers (the sibling fastapi-template)",
          "Choice [1/2]: ",
        ].join("\n"),
      );
      const chosen = parseChoice(answer);
      if (chosen) {
        return chosen;
      }
    }
  } finally {
    prompt.close();
  }
}

function chosenFromArguments(argumentsList: string[]): Backend | null {
  const index = argumentsList.indexOf("--backend");
  return index === -1 ? null : parseChoice(argumentsList[index + 1] ?? "");
}

async function main(): Promise<void> {
  const chosen =
    chosenFromArguments(process.argv.slice(2)) ?? (process.stdin.isTTY ? await ask() : null);

  if (!chosen) {
    console.error("Pass --backend local or --backend api when there is no terminal to ask in.");
    process.exitCode = 1;
    return;
  }

  applyBackend(chosen);

  const next =
    chosen === "local"
      ? "cp .env.example .env.local && pnpm dev"
      : "start fastapi-template (docker compose up -d), then: cp .env.example .env.local && pnpm dev";
  console.log(`Backend set to ${chosen}. The other one is gone from the tree.\nNext: ${next}`);
}

if (process.argv[1]?.endsWith("setup.ts")) {
  await main();
}
