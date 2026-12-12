import { describe, expect, it } from "vitest";
import { localBackend } from "../../../test/local-backend";

describe("the local notes", () => {
  it("lists the newest first", async () => {
    const { notes, signUp } = await localBackend();
    const { userId } = await signUp();

    await notes.add({ ownerId: userId, text: "first" }, 10);
    const second = await notes.add({ ownerId: userId, text: "second" }, 10);

    expect((await notes.listByOwner(userId)).map((note) => note.text)).toEqual(["second", "first"]);
    expect(second).toMatchObject({ ownerId: userId, text: "second" });
  });

  it("never shows one owner another's notes", async () => {
    const { notes, signUp, jar } = await localBackend();
    const ada = await signUp("ada@example.com");
    jar.delete("session");
    const bob = await signUp("bob@example.com");

    await notes.add({ ownerId: ada.userId, text: "private" }, 10);

    await expect(notes.listByOwner(bob.userId)).resolves.toEqual([]);
  });

  it("stops at the limit even when adds arrive together", async () => {
    const { notes, signUp } = await localBackend();
    const { userId } = await signUp();

    const added = await Promise.all(
      ["a", "b", "c", "d"].map((text) => notes.add({ ownerId: userId, text }, 2)),
    );

    expect(added.filter((note) => note !== null)).toHaveLength(2);
    await expect(notes.listByOwner(userId)).resolves.toHaveLength(2);
  });

  it("counts the limit per owner", async () => {
    const { notes, signUp, jar } = await localBackend();
    const ada = await signUp("ada@example.com");
    jar.delete("session");
    const bob = await signUp("bob@example.com");

    await notes.add({ ownerId: ada.userId, text: "one" }, 1);

    await expect(notes.add({ ownerId: ada.userId, text: "two" }, 1)).resolves.toBeNull();
    await expect(notes.add({ ownerId: bob.userId, text: "one" }, 1)).resolves.not.toBeNull();
  });
});
