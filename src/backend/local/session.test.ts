import { describe, expect, it } from "vitest";
import { localBackend, PASSWORD } from "../../../test/local-backend";

describe("the local session provider", () => {
  it("registers an account and signs it in", async () => {
    const { session, jar } = await localBackend();

    const result = await session.register({
      email: "ada@example.com",
      password: PASSWORD,
      name: "Ada",
    });

    expect(result).toMatchObject({ email: "ada@example.com", name: "Ada", role: "user" });
    expect(jar.get("session")?.value).toBeTruthy();
    await expect(session.read()).resolves.toMatchObject({ email: "ada@example.com" });
  });

  it("stores no token or password in the clear", async () => {
    const { signUp, jar, database } = await localBackend();
    await signUp();

    const stored = JSON.stringify([
      database.prepare("SELECT * FROM users").all(),
      database.prepare("SELECT * FROM sessions").all(),
    ]);

    expect(stored).not.toContain(PASSWORD);
    expect(stored).not.toContain(jar.get("session")?.value ?? "missing");
  });

  it("refuses an address that already has an account, whatever its case", async () => {
    const { session, signUp } = await localBackend();
    await signUp("ada@example.com");

    await expect(
      session.register({ email: "ADA@example.com", password: PASSWORD }),
    ).resolves.toEqual({ refused: "taken" });
  });

  it("registers without a name", async () => {
    const { session } = await localBackend();

    await expect(
      session.register({ email: "bob@example.com", password: PASSWORD }),
    ).resolves.toMatchObject({ name: null });
  });

  it("signs in with the right password", async () => {
    const { session, signUp, jar } = await localBackend();
    await signUp();
    jar.delete("session");

    const result = await session.create({ email: "ada@example.com", password: PASSWORD });

    expect(result).toMatchObject({ email: "ada@example.com" });
    expect(jar.get("session")).toBeDefined();
  });

  it.each([
    ["a wrong password", "ada@example.com", "wrong password"],
    ["an unknown address", "nobody@example.com", PASSWORD],
  ])("refuses %s the same way", async (_label, email, password) => {
    const { session, signUp, jar } = await localBackend();
    await signUp();
    jar.delete("session");

    await expect(session.create({ email, password })).resolves.toBeNull();
    expect(jar.get("session")).toBeUndefined();
  });

  it("reads nothing without a cookie", async () => {
    const { session } = await localBackend();

    await expect(session.read()).resolves.toBeNull();
  });

  it("reads nothing once the session has expired", async () => {
    const { session, signUp, database } = await localBackend();
    await signUp();
    database.exec("UPDATE sessions SET expires_at = 1");

    await expect(session.read()).resolves.toBeNull();
  });

  it("reads nothing for a cookie it never issued", async () => {
    const { session, jar } = await localBackend();
    jar.set("session", "forged");

    await expect(session.read()).resolves.toBeNull();
  });

  it("ends the session on sign out", async () => {
    const { session, signUp, jar, database } = await localBackend();
    await signUp();

    await session.destroy();

    expect(jar.get("session")).toBeUndefined();
    expect(database.prepare("SELECT * FROM sessions").all()).toHaveLength(0);
    await expect(session.read()).resolves.toBeNull();
  });

  it("signs out cleanly with no session", async () => {
    const { session } = await localBackend();

    await expect(session.destroy()).resolves.toBeUndefined();
  });

  it("drops expired sessions when someone signs in", async () => {
    const { signUp, database, session, jar } = await localBackend();
    const { userId } = await signUp();
    database
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('stale', ?, ?)")
      .run(Number(userId), Date.now() - 1000);
    jar.delete("session");

    await session.create({ email: "ada@example.com", password: PASSWORD });

    const hashes = database.prepare("SELECT token_hash FROM sessions").all();
    expect(hashes).toHaveLength(2);
    expect(hashes).not.toContainEqual({ token_hash: "stale" });
  });
});
