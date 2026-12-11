import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return (await import("@/backend/local/env")).backendEnv;
}

describe("the local environment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads the configured path", async () => {
    vi.stubEnv("DATABASE_PATH", "/var/lib/app/app.db");

    expect((await loadEnv()).DATABASE_PATH).toBe("/var/lib/app/app.db");
  });

  it("falls back to a file under ./data when the path is blank", async () => {
    vi.stubEnv("DATABASE_PATH", "");

    expect((await loadEnv()).DATABASE_PATH).toBe("./data/app.db");
  });
});
