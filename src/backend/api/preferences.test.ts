import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/backend/errors";

const { apiGet, apiSend } = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }));

vi.mock("@/backend/api/client", () => ({ apiGet, apiSend }));

const { apiPreferences } = await import("@/backend/api/preferences");

const stored = { locale: "pt-BR", theme: "dark", show_request_id: false, features: null };

describe("apiPreferences.read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the stored row", async () => {
    apiGet.mockResolvedValue(stored);

    await expect(apiPreferences.read()).resolves.toEqual(stored);
  });

  it("returns nothing for a visitor with no account", async () => {
    apiGet.mockRejectedValue(new ApiError(401, "no session", null));

    await expect(apiPreferences.read()).resolves.toBeNull();
  });

  it("returns nothing when the row is malformed", async () => {
    apiGet.mockResolvedValue({ ...stored, theme: "sepia" });

    await expect(apiPreferences.read()).resolves.toBeNull();
  });

  it("lets anything that is not an API failure through", async () => {
    apiGet.mockRejectedValue(new TypeError("fetch failed"));

    await expect(apiPreferences.read()).rejects.toBeInstanceOf(TypeError);
  });
});

describe("apiPreferences.save", () => {
  it("patches only what changed", async () => {
    apiSend.mockResolvedValue(undefined);

    await apiPreferences.save({ theme: "light" });

    expect(apiSend).toHaveBeenCalledWith("PATCH", "/users/me/preferences", { theme: "light" });
  });
});
