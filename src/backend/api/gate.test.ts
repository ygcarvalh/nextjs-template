import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { exchangeRefresh } = vi.hoisted(() => ({ exchangeRefresh: vi.fn() }));

vi.mock("@/backend/api/token-exchange", () => ({ exchangeRefresh }));

const { sessionGate } = await import("@/backend/api/gate");

function token(expSeconds: number): string {
  const payload = btoa(JSON.stringify({ exp: expSeconds }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `header.${payload}.signature`;
}

const FRESH = token(Math.floor(Date.now() / 1000) + 3600);
const STALE = token(Math.floor(Date.now() / 1000) + 10);

function open(cookie: string, forwarded = new Headers({ cookie })) {
  const request = new NextRequest("http://localhost:3000/notes", { headers: { cookie } });
  return sessionGate.open(request, forwarded, "req-1").then((state) => ({ state, forwarded }));
}

describe("the api session gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is signed out with no cookie", async () => {
    const { state } = await open("");

    expect(state.signedIn).toBe(false);
  });

  it("does not rotate a token with time left on it", async () => {
    const { state } = await open(`access=${FRESH}; refresh=${FRESH}`);

    expect(state.signedIn).toBe(true);
    expect(exchangeRefresh).not.toHaveBeenCalled();
  });

  it("rotates a token about to expire, forwards the new one and writes both cookies", async () => {
    exchangeRefresh.mockResolvedValue({ access_token: FRESH, refresh_token: FRESH });

    const { state, forwarded } = await open(`access=${STALE}; refresh=${FRESH}`);
    const response = NextResponse.next();
    state.seal(response);

    expect(exchangeRefresh).toHaveBeenCalledTimes(1);
    expect(state.signedIn).toBe(true);
    expect(forwarded.get("cookie")).toContain(`access=${FRESH}`);
    expect(response.cookies.get("access")?.value).toBe(FRESH);
    expect(response.cookies.get("refresh")?.value).toBe(FRESH);
  });

  it("rotates when the access cookie is gone but the refresh one is not", async () => {
    exchangeRefresh.mockResolvedValue({ access_token: FRESH, refresh_token: FRESH });

    const { state } = await open(`refresh=${FRESH}`);

    expect(state.signedIn).toBe(true);
  });

  it("signs the visitor out and clears both cookies when the refresh is refused", async () => {
    exchangeRefresh.mockResolvedValue(null);

    const { state } = await open(`access=${STALE}; refresh=${FRESH}`);
    const response = NextResponse.next();
    state.seal(response);

    expect(state.signedIn).toBe(false);
    expect(response.cookies.get("access")?.value).toBe("");
    expect(response.cookies.get("refresh")?.value).toBe("");
  });
});
