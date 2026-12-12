import { beforeEach, describe, expect, it, vi } from "vitest";

const { deleteAccount, destroySession, redirect } = vi.hoisted(() => ({
  deleteAccount: vi.fn(),
  destroySession: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/backend", () => ({ backend: { account: { deleteAccount } } }));
vi.mock("@/features/auth/server/session", () => ({ destroySession }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/i18n/server", () => ({
  getDictionary: async () => ({ settings: { wrongPassword: "wrong" } }),
}));

const { ApiError } = await import("@/backend/errors");
const { deactivateAccount } = await import("@/features/settings/server/settings-actions");

function form(password: string): FormData {
  const data = new FormData();
  data.set("password", password);
  return data;
}

describe("deactivateAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("closes the account, ends the session and leaves", async () => {
    await deactivateAccount({ error: null }, form("secret"));

    expect(deleteAccount).toHaveBeenCalledWith("secret");
    expect(destroySession).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("keeps the session and says so when the password is wrong", async () => {
    deleteAccount.mockRejectedValue(new ApiError(403, "Password is incorrect", null));

    await expect(deactivateAccount({ error: null }, form("nope"))).resolves.toEqual({
      error: "wrong",
    });
    expect(destroySession).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("does not hide any other failure", async () => {
    deleteAccount.mockRejectedValue(new ApiError(500, "boom", null));

    await expect(deactivateAccount({ error: null }, form("secret"))).rejects.toMatchObject({
      status: 500,
    });
  });
});
