import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return (await import("@/backend/api/env")).backendEnv;
}

describe("the api environment", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("exposes validated values", async () => {
    const env = await loadEnv();

    expect(env.API_URL).toBe("http://127.0.0.1:8000/api/v1");
    expect(env.API_TIMEOUT_MS).toBe(10_000);
  });

  it("rejects an API_URL that is not a URL", async () => {
    vi.stubEnv("API_URL", "127.0.0.1:8000");

    await expect(loadEnv()).rejects.toThrow("Invalid environment variables");
  });

  it("rejects a missing API_URL", async () => {
    vi.stubEnv("API_URL", "");

    await expect(loadEnv()).rejects.toThrow("Invalid environment variables");
  });

  it("rejects a timeout that is not a positive number", async () => {
    vi.stubEnv("API_TIMEOUT_MS", "-5");

    await expect(loadEnv()).rejects.toThrow("Invalid environment variables");
  });
});
