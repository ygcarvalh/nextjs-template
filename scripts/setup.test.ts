import { describe, expect, it } from "vitest";
import { dropSetupScript, keepOnlyBackend, otherBackend, selectComposition } from "./setup";

describe("selectComposition", () => {
  it.each([
    ["local", 'export { backend } from "./api";', 'export { backend } from "./local";'],
    [
      "api",
      'export { sessionGate } from "./api/gate";',
      'export { sessionGate } from "./api/gate";',
    ],
    [
      "local",
      'export { sessionGate } from "./api/gate";',
      'export { sessionGate } from "./local/gate";',
    ],
  ] as const)("points the %s choice at its own folder", (chosen, before, after) => {
    expect(selectComposition(before, chosen)).toBe(after);
  });

  it("works from either starting point", () => {
    expect(selectComposition('from "./local"', "api")).toBe('from "./api"');
  });
});

describe("keepOnlyBackend", () => {
  const source = [
    "shared",
    "# [api:start]",
    "API_URL=x",
    "# [api:end]",
    "# [local:start]",
    "DATABASE_PATH=y",
    "# [local:end]",
    "tail",
  ].join("\n");

  it("keeps the chosen section and drops the other, markers included", () => {
    expect(keepOnlyBackend(source, "local")).toBe("shared\nDATABASE_PATH=y\ntail");
    expect(keepOnlyBackend(source, "api")).toBe("shared\nAPI_URL=x\ntail");
  });

  it("leaves a file with no markers alone", () => {
    expect(keepOnlyBackend("a\nb", "api")).toBe("a\nb");
  });

  it("understands html comment markers", () => {
    const markdown = "a\n<!-- [api:start] -->\nfastapi\n<!-- [api:end] -->\nb";

    expect(keepOnlyBackend(markdown, "local")).toBe("a\nb");
  });
});

describe("dropSetupScript", () => {
  it("removes the one script and keeps the rest", () => {
    const manifest = JSON.stringify({
      name: "x",
      scripts: { dev: "next dev", "backend:setup": "node" },
    });

    expect(JSON.parse(dropSetupScript(manifest))).toEqual({
      name: "x",
      scripts: { dev: "next dev" },
    });
  });
});

describe("otherBackend", () => {
  it("names the one to discard", () => {
    expect(otherBackend("local")).toBe("api");
    expect(otherBackend("api")).toBe("local");
  });
});
