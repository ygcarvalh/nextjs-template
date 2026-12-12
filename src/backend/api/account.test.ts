import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiSend } = vi.hoisted(() => ({ apiSend: vi.fn() }));

vi.mock("@/backend/api/client", () => ({ apiSend }));

const { apiAccount } = await import("@/backend/api/account");

describe("apiAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("patches the profile", async () => {
    await apiAccount.updateProfile({ email: "ada@example.com", name: null });

    expect(apiSend).toHaveBeenCalledWith("PATCH", "/users/me", {
      email: "ada@example.com",
      name: null,
    });
  });

  it("sends both passwords under the API's names", async () => {
    await apiAccount.changePassword({ currentPassword: "old", newPassword: "new" });

    expect(apiSend).toHaveBeenCalledWith("POST", "/auth/password", {
      current_password: "old",
      new_password: "new",
    });
  });

  it("deletes the account", async () => {
    await apiAccount.deleteAccount("secret");

    expect(apiSend).toHaveBeenCalledWith("DELETE", "/users/me", { password: "secret" });
  });
});
