import { describe, expect, it } from "vitest";
import { setupCommands } from "@/backend/api/setup-commands";

describe("the api setup commands", () => {
  it("go from cloning to running the app", () => {
    expect(setupCommands[0]).toMatch(/^git clone/);
    expect(setupCommands.at(-1)).toBe("pnpm dev");
  });
});
