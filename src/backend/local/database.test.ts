import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDatabase } from "@/backend/local/database";

function version(database: ReturnType<typeof createDatabase>): number {
  return (database.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
}

describe("createDatabase", () => {
  const directories: string[] = [];

  afterEach(() => {
    for (const directory of directories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("creates the schema once", () => {
    const database = createDatabase(":memory:");

    expect(version(database)).toBe(1);
    expect(() => database.prepare("SELECT * FROM users").all()).not.toThrow();
  });

  it("creates the folder of a file database and keeps its data across opens", () => {
    const directory = mkdtempSync(join(tmpdir(), "local-db-"));
    directories.push(directory);
    const path = join(directory, "nested", "app.db");

    const first = createDatabase(path);
    first.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)").run("a@b.co", "x");
    first.close();
    const second = createDatabase(path);

    expect(version(second)).toBe(1);
    expect(second.prepare("SELECT email FROM users").all()).toHaveLength(1);
    second.close();
  });

  it("enforces foreign keys", () => {
    const database = createDatabase(":memory:");

    expect(() =>
      database
        .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('t', 99, 1)")
        .run(),
    ).toThrow();
  });
});

describe("database", () => {
  it("opens one shared connection from the configured path", async () => {
    vi.resetModules();
    vi.stubEnv("DATABASE_PATH", ":memory:");
    const { database } = await import("@/backend/local/database");

    expect(database()).toBe(database());
    vi.unstubAllEnvs();
  });
});
