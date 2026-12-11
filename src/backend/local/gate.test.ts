import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { localBackend } from "../../../test/local-backend";

async function gateFor(cookie?: string) {
  vi.doUnmock("@/backend/local/database");
  const harness = await localBackend();
  vi.doMock("@/backend/local/database", async () => ({
    ...(await vi.importActual<typeof import("@/backend/local/database")>(
      "@/backend/local/database",
    )),
    database: () => harness.database,
  }));
  const { sessionGate } = await import("@/backend/local/gate");
  const request = new NextRequest("http://localhost:3000/", {
    headers: cookie ? { cookie } : {},
  });
  return { harness, sessionGate, request };
}

describe("the local session gate", () => {
  it("is signed out with no cookie", async () => {
    const { sessionGate, request } = await gateFor();

    await expect(sessionGate.open(request, new Headers(), "req-1")).resolves.toMatchObject({
      signedIn: false,
    });
  });

  it("is signed in with a live session", async () => {
    const { harness, sessionGate } = await gateFor();
    await harness.signUp();
    const token = harness.jar.get("session")?.value ?? "";
    const request = new NextRequest("http://localhost:3000/", {
      headers: { cookie: `session=${token}` },
    });

    const state = await sessionGate.open(request, new Headers(), "req-1");

    expect(state.signedIn).toBe(true);
    expect(() => state.seal(NextResponse.next())).not.toThrow();
  });

  it("is signed out when the session is gone, so the sign-in page is not bounced", async () => {
    const { harness, sessionGate } = await gateFor();
    await harness.signUp();
    const token = harness.jar.get("session")?.value ?? "";
    harness.database.exec("DELETE FROM sessions");
    const request = new NextRequest("http://localhost:3000/", {
      headers: { cookie: `session=${token}` },
    });

    await expect(sessionGate.open(request, new Headers(), "req-1")).resolves.toMatchObject({
      signedIn: false,
    });
  });
});
