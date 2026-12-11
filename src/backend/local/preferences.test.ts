import { describe, expect, it } from "vitest";
import { localBackend } from "../../../test/local-backend";

describe("the local preferences", () => {
  it("reads nothing for a visitor", async () => {
    const { preferences } = await localBackend();

    await expect(preferences.read()).resolves.toBeNull();
  });

  it("starts from the defaults", async () => {
    const { preferences, signUp } = await localBackend();
    await signUp();

    await expect(preferences.read()).resolves.toEqual({
      locale: "en-US",
      theme: "system",
      show_request_id: true,
      features: null,
    });
  });

  it("changes only what it is given", async () => {
    const { preferences, signUp } = await localBackend();
    await signUp();

    await preferences.save({ theme: "dark" });
    await preferences.save({ show_request_id: false, features: "notes" });
    await preferences.save({ locale: "pt-BR" });

    await expect(preferences.read()).resolves.toEqual({
      locale: "pt-BR",
      theme: "dark",
      show_request_id: false,
      features: "notes",
    });
  });

  it("can hand the feature list back to the environment", async () => {
    const { preferences, signUp } = await localBackend();
    await signUp();
    await preferences.save({ features: "notes" });

    await preferences.save({ features: null });

    await expect(preferences.read()).resolves.toMatchObject({ features: null });
  });

  it("keeps each account's own", async () => {
    const { preferences, signUp, jar } = await localBackend();
    await signUp("ada@example.com");
    await preferences.save({ theme: "dark" });
    jar.delete("session");
    await signUp("bob@example.com");

    await expect(preferences.read()).resolves.toMatchObject({ theme: "system" });
  });

  it("refuses a value it does not know", async () => {
    const { preferences, signUp } = await localBackend();
    await signUp();

    await expect(preferences.save({ theme: "sepia" as "dark" })).rejects.toMatchObject({
      status: 422,
    });
  });

  it("refuses a write without a session", async () => {
    const { preferences } = await localBackend();

    await expect(preferences.save({ theme: "dark" })).rejects.toMatchObject({ status: 401 });
  });
});
