import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/backend/errors";

const {
  apiGet,
  apiSend,
  readTokens,
  writeTokens,
  clearTokens,
  exchangeCredentials,
  revokeRefresh,
  outboundRequestId,
} = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(),
  readTokens: vi.fn<() => Promise<{ access: string | null; refresh: string | null }>>(),
  writeTokens: vi.fn<() => Promise<void>>(),
  clearTokens: vi.fn<() => Promise<void>>(),
  exchangeCredentials: vi.fn(),
  revokeRefresh: vi.fn<() => Promise<void>>(),
  outboundRequestId: vi.fn<() => Promise<string | null>>(),
}));

vi.mock("@/backend/api/client", () => ({ apiGet, apiSend }));
vi.mock("@/backend/api/tokens", () => ({ readTokens, writeTokens, clearTokens }));
vi.mock("@/backend/api/token-exchange", () => ({ exchangeCredentials, revokeRefresh }));
vi.mock("@/lib/request-id-server", () => ({ outboundRequestId }));

const { apiSessionProvider } = await import("@/backend/api/session");

const user = { id: 7, email: "ada@example.com", name: "Ada", roles: ["user", "superadmin"] };

describe("apiSessionProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    outboundRequestId.mockResolvedValue("abc-123");
    readTokens.mockResolvedValue({ access: "a", refresh: "r" });
    writeTokens.mockResolvedValue();
    clearTokens.mockResolvedValue();
  });

  it("reads nothing when the browser carries no cookies", async () => {
    readTokens.mockResolvedValue({ access: null, refresh: null });

    await expect(apiSessionProvider.read()).resolves.toBeNull();
    expect(apiGet).not.toHaveBeenCalled();
  });

  it("maps the account the API describes", async () => {
    apiGet.mockResolvedValue(user);

    await expect(apiSessionProvider.read()).resolves.toEqual({
      userId: "7",
      email: "ada@example.com",
      name: "Ada",
      role: "admin",
    });
  });

  it("treats an account without the superadmin role as a plain user", async () => {
    apiGet.mockResolvedValue({ ...user, roles: ["user"] });

    await expect(apiSessionProvider.read()).resolves.toMatchObject({ role: "user" });
  });

  it("reads nothing when the API refuses", async () => {
    apiGet.mockRejectedValue(new ApiError(401, "expired", null, true));

    await expect(apiSessionProvider.read()).resolves.toBeNull();
  });

  it("reads nothing when the body is not an account", async () => {
    apiGet.mockResolvedValue({ id: "seven" });

    await expect(apiSessionProvider.read()).resolves.toBeNull();
  });

  it("lets anything that is not an API failure through", async () => {
    apiGet.mockRejectedValue(new TypeError("fetch failed"));

    await expect(apiSessionProvider.read()).rejects.toBeInstanceOf(TypeError);
  });

  it("exchanges credentials, stores the pair and reads the account back", async () => {
    exchangeCredentials.mockResolvedValue({ access_token: "a", refresh_token: "r" });
    apiGet.mockResolvedValue(user);

    await expect(
      apiSessionProvider.create({ email: "ada@example.com", password: "secret" }),
    ).resolves.toMatchObject({ email: "ada@example.com" });

    expect(exchangeCredentials).toHaveBeenCalledWith(
      { email: "ada@example.com", password: "secret" },
      "abc-123",
    );
    expect(writeTokens).toHaveBeenCalledTimes(1);
  });

  it("creates nothing when the credentials are refused", async () => {
    exchangeCredentials.mockResolvedValue(null);

    await expect(
      apiSessionProvider.create({ email: "ada@example.com", password: "wrong" }),
    ).resolves.toBeNull();
    expect(writeTokens).not.toHaveBeenCalled();
  });

  it("creates the account and opens its first session in the same call", async () => {
    apiSend.mockResolvedValue({ id: 7 });
    exchangeCredentials.mockResolvedValue({ access_token: "a", refresh_token: "r" });
    apiGet.mockResolvedValue(user);

    await expect(
      apiSessionProvider.register({ email: "ada@example.com", password: "secret", name: "Ada" }),
    ).resolves.toMatchObject({ email: "ada@example.com" });

    expect(apiSend).toHaveBeenCalledWith("POST", "/users", {
      email: "ada@example.com",
      password: "secret",
      name: "Ada",
    });
  });

  it("names a taken address for what it is", async () => {
    apiSend.mockRejectedValue(new ApiError(409, "Email already registered", null));

    await expect(
      apiSessionProvider.register({ email: "ada@example.com", password: "secret" }),
    ).resolves.toEqual({ refused: "taken" });
    expect(exchangeCredentials).not.toHaveBeenCalled();
  });

  it("keeps every other API refusal vague", async () => {
    apiSend.mockRejectedValue(new ApiError(429, "Too many requests", null));

    await expect(
      apiSessionProvider.register({ email: "ada@example.com", password: "secret" }),
    ).resolves.toEqual({ refused: "unavailable" });
  });

  it("refuses when the account is created but will not open", async () => {
    apiSend.mockResolvedValue({ id: 7 });
    exchangeCredentials.mockResolvedValue(null);

    await expect(
      apiSessionProvider.register({ email: "ada@example.com", password: "secret" }),
    ).resolves.toEqual({ refused: "unavailable" });
  });

  it("lets a transport failure during sign-up through", async () => {
    apiSend.mockRejectedValue(new TypeError("fetch failed"));

    await expect(
      apiSessionProvider.register({ email: "ada@example.com", password: "secret" }),
    ).rejects.toBeInstanceOf(TypeError);
  });

  it("retires the refresh token before dropping the cookies", async () => {
    revokeRefresh.mockResolvedValue();

    await apiSessionProvider.destroy();

    expect(revokeRefresh).toHaveBeenCalledWith("r", "abc-123");
    expect(clearTokens).toHaveBeenCalledTimes(1);
  });

  it("still drops the cookies when there was no refresh token", async () => {
    readTokens.mockResolvedValue({ access: "a", refresh: null });

    await apiSessionProvider.destroy();

    expect(revokeRefresh).not.toHaveBeenCalled();
    expect(clearTokens).toHaveBeenCalledTimes(1);
  });
});
