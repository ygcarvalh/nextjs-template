import { beforeEach, describe, expect, it, vi } from "vitest";

const { served, readPreferences } = vi.hoisted(() => ({
  served: vi.fn(),
  readPreferences: vi.fn(),
}));

vi.mock("@/backend", () => ({ backend: { served } }));
vi.mock("@/features/preferences/server/preferences", () => ({ readPreferences }));

async function load() {
  vi.resetModules();
  return import("@/features/preferences/server/features");
}

describe("enabledFlags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("follows the environment for an account that named nothing", async () => {
    readPreferences.mockResolvedValue({ features: null });
    const { enabledFlags } = await load();

    await expect(enabledFlags()).resolves.toEqual(new Set(["notes"]));
  });

  it("follows the environment for a visitor with no account", async () => {
    readPreferences.mockResolvedValue(null);
    const { enabledFlags } = await load();

    await expect(enabledFlags()).resolves.toEqual(new Set(["notes"]));
  });

  it("lets the account's own list win", async () => {
    readPreferences.mockResolvedValue({ features: "" });
    const { enabledFlags } = await load();

    await expect(enabledFlags()).resolves.toEqual(new Set());
  });
});

describe("followsEnvironment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    [null, true],
    [{ features: null }, true],
    [{ features: "" }, false],
    [{ features: "notes" }, false],
  ])("reads %o as %s", async (stored, expected) => {
    readPreferences.mockResolvedValue(stored);
    const { followsEnvironment } = await load();

    await expect(followsEnvironment()).resolves.toBe(expected);
  });
});

describe("servedFeatures", () => {
  it("reports what the backend serves", async () => {
    served.mockResolvedValue(new Set(["request-log"]));
    const { servedFeatures } = await load();

    await expect(servedFeatures()).resolves.toEqual(new Set(["request-log"]));
  });
});
