import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/backend/errors";

const { apiGet } = vi.hoisted(() => ({ apiGet: vi.fn() }));

vi.mock("@/backend/api/client", () => ({ apiGet }));

const { apiServed } = await import("@/backend/api/served");

describe("apiServed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads what the API says it serves", async () => {
    apiGet.mockResolvedValue({ flags: ["items", "request-log"] });

    await expect(apiServed()).resolves.toEqual(new Set(["items", "request-log"]));
  });

  it("assumes nothing when the API refuses", async () => {
    apiGet.mockRejectedValue(new ApiError(401, "no session", null));

    await expect(apiServed()).resolves.toEqual(new Set());
  });

  it.each([[{}], [{ flags: "notes" }], [{ flags: [1, "items"] }]])(
    "keeps only the names in %o",
    async (answer) => {
      apiGet.mockResolvedValue(answer);

      const served = await apiServed();
      expect([...served].every((flag) => typeof flag === "string")).toBe(true);
    },
  );

  it("lets anything that is not an API failure through", async () => {
    apiGet.mockRejectedValue(new TypeError("fetch failed"));

    await expect(apiServed()).rejects.toBeInstanceOf(TypeError);
  });
});
