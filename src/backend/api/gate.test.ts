import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";

const { rotateSession, applyRotation } = vi.hoisted(() => ({
  rotateSession: vi.fn(),
  applyRotation: vi.fn(),
}));

vi.mock("@/backend/api/session-rotation", () => ({ rotateSession, applyRotation }));

const { sessionGate } = await import("@/backend/api/gate");

describe("sessionGate", () => {
  it("rotates from the cookies the request carries and seals the response with the result", async () => {
    const rotation = { pair: null, revoked: false, signedIn: true };
    rotateSession.mockResolvedValue(rotation);
    const request = new NextRequest("http://localhost:3000/", {
      headers: { cookie: "access=a; refresh=r" },
    });
    const forwarded = new Headers();

    const state = await sessionGate.open(request, forwarded, "req-1");
    const response = NextResponse.next();
    state.seal(response);

    expect(state.signedIn).toBe(true);
    expect(rotateSession).toHaveBeenCalledWith({ access: "a", refresh: "r" }, forwarded, "req-1");
    expect(applyRotation).toHaveBeenCalledWith(response, rotation);
  });
});
