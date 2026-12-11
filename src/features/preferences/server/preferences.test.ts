import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, type Jar, mockNextHeaders } from "../../../../test/next-headers";

const { read, save } = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));

vi.mock("@/backend", () => ({ backend: { preferences: { read, save } } }));

async function load(): Promise<{
  jar: Jar;
  module: typeof import("@/features/preferences/server/preferences");
}> {
  vi.resetModules();
  const jar = cookieJar();
  mockNextHeaders(jar);
  return { jar, module: await import("@/features/preferences/server/preferences") };
}

describe("readPreferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps what the backend stored", async () => {
    read.mockResolvedValue({
      locale: "pt-BR",
      theme: "dark",
      show_request_id: false,
      features: "notes",
    });
    const { module } = await load();

    await expect(module.readPreferences()).resolves.toEqual({
      locale: "pt-BR",
      theme: "dark",
      showRequestId: false,
      features: "notes",
    });
  });

  it("falls back to the default language for one it does not ship", async () => {
    read.mockResolvedValue({
      locale: "fr-FR",
      theme: "system",
      show_request_id: true,
      features: null,
    });
    const { module } = await load();

    await expect(module.readPreferences()).resolves.toMatchObject({ locale: "en-US" });
  });

  it("returns nothing for a visitor with no account", async () => {
    read.mockResolvedValue(null);
    const { module } = await load();

    await expect(module.readPreferences()).resolves.toBeNull();
  });
});

describe("savePreferences", () => {
  it("patches only what changed", async () => {
    save.mockResolvedValue(undefined);
    const { module } = await load();

    await module.savePreferences({ theme: "light" });

    expect(save).toHaveBeenCalledWith({ theme: "light" });
  });
});

describe("adoptStoredPreferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("writes the account's language and chrome into cookies", async () => {
    read.mockResolvedValue({
      locale: "pt-BR",
      theme: "dark",
      show_request_id: false,
      features: null,
    });
    const { jar, module } = await load();

    await module.adoptStoredPreferences();

    expect(jar.get("locale")?.value).toBe("pt-BR");
    expect(JSON.parse(jar.get("preferences")?.value ?? "{}")).toEqual({
      theme: "dark",
      showRequestId: false,
    });
  });

  it("leaves the cookies alone when there is nothing stored", async () => {
    read.mockResolvedValue(null);
    const { jar, module } = await load();

    await module.adoptStoredPreferences();

    expect(jar.get("locale")).toBeUndefined();
    expect(jar.get("preferences")).toBeUndefined();
  });
});

describe("the chrome cookie", () => {
  it("defaults for a visitor who has never chosen", async () => {
    const { module } = await load();

    await expect(module.readChromePreferences()).resolves.toEqual({
      theme: "system",
      showRequestId: true,
    });
  });

  it("keeps what it was not asked to change", async () => {
    const { jar, module } = await load();

    await module.rememberChromePreference({ theme: "light" });
    await module.rememberChromePreference({ showRequestId: false });

    await expect(module.readChromePreferences()).resolves.toEqual({
      theme: "light",
      showRequestId: false,
    });
    expect(jar.options.get("preferences")).toMatchObject({ httpOnly: true, path: "/" });
  });
});
