import { describe, expect, it } from "vitest";
import {
  dropEnvLine,
  dropSetupScript,
  keepOnlyBackend,
  otherBackend,
  selectComposition,
} from "./setup";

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

  it("closes the gap a dropped section leaves", () => {
    const gapped = "a\n\n<!-- [api:start] -->\nx\n<!-- [api:end] -->\n\nb";

    expect(keepOnlyBackend(gapped, "local")).toBe("a\n\nb");
  });

  it("always drops the setup section", () => {
    const setup = "a\n<!-- [setup:start] -->\nrun it\n<!-- [setup:end] -->\nb";

    expect(keepOnlyBackend(setup, "api")).toBe("a\nb");
    expect(keepOnlyBackend(setup, "local")).toBe("a\nb");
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

describe("dropEnvLine", () => {
  it("removes the one variable and keeps its neighbours", () => {
    const source = '    env: {\n      API_URL: "x",\n      DATABASE_PATH: ":memory:",\n    },';

    expect(dropEnvLine(source, "API_URL")).toBe(
      '    env: {\n      DATABASE_PATH: ":memory:",\n    },',
    );
  });
});
