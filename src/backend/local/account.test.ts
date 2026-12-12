import { describe, expect, it } from "vitest";
import { localBackend, PASSWORD } from "../../../test/local-backend";

describe("the local account", () => {
  it("updates the profile", async () => {
    const { account, signUp, session } = await localBackend();
    await signUp();

    await account.updateProfile({ email: "ada@new.example.com", name: null });

    await expect(session.read()).resolves.toMatchObject({
      email: "ada@new.example.com",
      name: null,
    });
  });

  it("keeps the address when only the name changes", async () => {
    const { account, signUp, session } = await localBackend();
    await signUp();

    await account.updateProfile({ email: "ada@example.com", name: "Countess" });

    await expect(session.read()).resolves.toMatchObject({ name: "Countess" });
  });

  it("refuses an address another account holds", async () => {
    const { account, signUp, session, jar } = await localBackend();
    await signUp("bob@example.com", "Bob");
    jar.delete("session");
    await session.register({ email: "ada@example.com", password: PASSWORD });

    await expect(
      account.updateProfile({ email: "bob@example.com", name: null }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("refuses every write without a session", async () => {
    const { account } = await localBackend();

    await expect(account.updateProfile({ email: "a@b.co", name: null })).rejects.toMatchObject({
      status: 401,
    });
    await expect(
      account.changePassword({ currentPassword: PASSWORD, newPassword: "another password" }),
    ).rejects.toMatchObject({ status: 401 });
    await expect(account.deleteAccount(PASSWORD)).rejects.toMatchObject({ status: 401 });
  });

  it("changes the password, ends the other sessions and keeps this one", async () => {
    const { account, signUp, session, jar, database } = await localBackend();
    await signUp();
    const here = jar.get("session")?.value ?? "";
    await session.create({ email: "ada@example.com", password: PASSWORD });
    const elsewhere = jar.get("session")?.value ?? "";
    jar.set("session", here);
    expect(database.prepare("SELECT * FROM sessions").all()).toHaveLength(2);

    await account.changePassword({
      currentPassword: PASSWORD,
      newPassword: "a brand new password",
    });

    expect(database.prepare("SELECT * FROM sessions").all()).toHaveLength(1);
    jar.set("session", elsewhere);
    await expect(session.read()).resolves.toBeNull();
    jar.set("session", here);
    await expect(session.read()).resolves.not.toBeNull();
    await expect(
      session.create({ email: "ada@example.com", password: "a brand new password" }),
    ).resolves.not.toBeNull();
  });

  it("refuses a wrong current password", async () => {
    const { account, signUp } = await localBackend();
    await signUp();

    await expect(
      account.changePassword({ currentPassword: "not it", newPassword: "a brand new password" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("keeps the account when the password is wrong", async () => {
    const { account, signUp, database } = await localBackend();
    await signUp();

    await expect(account.deleteAccount("not it")).rejects.toMatchObject({ status: 403 });

    expect(database.prepare("SELECT * FROM users").all()).toHaveLength(1);
  });

  it("deletes the account with everything it owns", async () => {
    const { account, signUp, notes, preferences, database, session } = await localBackend();
    const user = await signUp();
    await notes.add({ ownerId: user.userId, text: "remember" }, 10);
    await preferences.save({ theme: "dark" });

    await account.deleteAccount(PASSWORD);

    for (const table of ["users", "sessions", "notes", "preferences"]) {
      expect(database.prepare(`SELECT * FROM ${table}`).all()).toHaveLength(0);
    }
    await expect(session.read()).resolves.toBeNull();
  });
});
