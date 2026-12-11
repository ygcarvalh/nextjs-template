import { afterEach, describe, expect, it, vi } from "vitest";
import { seedDemoData } from "@/backend/api/seed";
import { DEMO_ACCOUNT } from "@/backend/demo";

describe("the api demo seed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("registers the demo account", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await seedDemoData();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:8000/api/v1/users");
    expect(JSON.parse(init.body)).toEqual(DEMO_ACCOUNT);
  });

  it("carries on when the account exists or the api is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    await expect(seedDemoData()).resolves.toBeUndefined();
  });
});
