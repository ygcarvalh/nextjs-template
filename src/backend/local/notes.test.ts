import { describe, expect, it } from "vitest";
import { localBackend } from "../../../test/local-backend";

describe("the local notes", () => {
  it("lists the newest first and counts what an owner has", async () => {
    const { notes, signUp } = await localBackend();
    const { userId } = await signUp();

    await notes.add({ ownerId: userId, text: "first" });
    const second = await notes.add({ ownerId: userId, text: "second" });

    expect((await notes.listByOwner(userId)).map((note) => note.text)).toEqual(["second", "first"]);
    expect(second).toMatchObject({ ownerId: userId, text: "second" });
    await expect(notes.countByOwner(userId)).resolves.toBe(2);
  });

  it("never shows one owner another's notes", async () => {
    const { notes, signUp, jar } = await localBackend();
    const ada = await signUp("ada@example.com");
    jar.delete("session");
    const bob = await signUp("bob@example.com");

    await notes.add({ ownerId: ada.userId, text: "private" });

    await expect(notes.listByOwner(bob.userId)).resolves.toEqual([]);
    await expect(notes.countByOwner(bob.userId)).resolves.toBe(0);
  });
});
