import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/backend/local/passwords";

describe("passwords", () => {
  it("accepts the password that was hashed", async () => {
    const stored = await hashPassword("s3cret-pass");

    await expect(verifyPassword("s3cret-pass", stored)).resolves.toBe(true);
  });

  it("refuses another password", async () => {
    const stored = await hashPassword("s3cret-pass");

    await expect(verifyPassword("other-pass", stored)).resolves.toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it.each([[""], ["no-separator"], [":"], ["abc:"]])(
    "refuses a malformed record %j",
    async (stored) => {
      await expect(verifyPassword("anything", stored)).resolves.toBe(false);
    },
  );

  it("refuses a record whose key has the wrong length", async () => {
    await expect(verifyPassword("anything", "00:00")).resolves.toBe(false);
  });
});
