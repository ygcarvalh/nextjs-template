import { describe, expect, it } from "vitest";
import { localBackend } from "../../../test/local-backend";

const none = { outcome: null, path: null, requestId: null, cursor: null };

function entry(
  index: number,
  overrides: Partial<{ statusCode: number; path: string; requestId: string }> = {},
) {
  return {
    requestId: overrides.requestId ?? `req-${index}`,
    method: "GET",
    path: overrides.path ?? "/api/notes",
    statusCode: overrides.statusCode ?? 200,
    durationMs: 1.5,
  };
}

describe("the local request log", () => {
  it("lists the newest first, shaped like the API's page", async () => {
    const { requests } = await localBackend();
    requests.record?.(entry(1));
    requests.record?.(entry(2, { statusCode: 404 }));

    const page = await requests.list(none);

    expect(page?.items.map((item) => item.request_id)).toEqual(["req-2", "req-1"]);
    expect(page?.items[0]).toMatchObject({
      method: "GET",
      path: "/api/notes",
      status_code: 404,
      duration_ms: 1.5,
      client_ip: null,
      user_id: null,
      outcome: "warning",
    });
    expect(page?.next_cursor).toBeNull();
  });

  it("pages with an opaque cursor", async () => {
    const { requests } = await localBackend();
    for (let index = 1; index <= 25; index += 1) {
      requests.record?.(entry(index));
    }

    const first = await requests.list(none);
    const second = await requests.list({ ...none, cursor: first?.next_cursor ?? null });

    expect(first?.items).toHaveLength(20);
    expect(first?.next_cursor).toMatch(/^[A-Za-z0-9_=-]+$/);
    expect(second?.items.map((item) => item.request_id)).toEqual([
      "req-5",
      "req-4",
      "req-3",
      "req-2",
      "req-1",
    ]);
    expect(second?.next_cursor).toBeNull();
  });

  it("ignores a cursor it cannot read", async () => {
    const { requests } = await localBackend();
    requests.record?.(entry(1));

    const page = await requests.list({ ...none, cursor: "not-a-cursor" });

    expect(page?.items).toHaveLength(1);
  });

  it.each([
    ["success", ["req-ok"]],
    ["warning", ["req-bad"]],
    ["error", ["req-boom", "req-zero"]],
  ] as const)("filters by the %s outcome", async (outcome, expected) => {
    const { requests } = await localBackend();
    requests.record?.(entry(1, { requestId: "req-ok", statusCode: 201 }));
    requests.record?.(entry(2, { requestId: "req-bad", statusCode: 422 }));
    requests.record?.(entry(3, { requestId: "req-boom", statusCode: 500 }));
    requests.record?.(entry(4, { requestId: "req-zero", statusCode: 0 }));

    const page = await requests.list({ ...none, outcome });

    expect(page?.items.map((item) => item.request_id).sort()).toEqual([...expected].sort());
  });

  it("filters by a piece of the path, taking wildcards literally", async () => {
    const { requests } = await localBackend();
    requests.record?.(entry(1, { path: "/api/notes" }));
    requests.record?.(entry(2, { path: "/api/account" }));
    requests.record?.(entry(3, { path: "/api/50%_off" }));

    expect((await requests.list({ ...none, path: "account" }))?.items).toHaveLength(1);
    expect((await requests.list({ ...none, path: "%" }))?.items).toHaveLength(1);
    expect((await requests.list({ ...none, path: "_" }))?.items).toHaveLength(1);
  });

  it("filters by request id", async () => {
    const { requests } = await localBackend();
    requests.record?.(entry(1));
    requests.record?.(entry(2));

    const page = await requests.list({ ...none, requestId: "req-2" });

    expect(page?.items.map((item) => item.request_id)).toEqual(["req-2"]);
  });

  it("prunes the oldest rows once every hundred entries, not on each one", async () => {
    const { requests, database } = await localBackend();
    database.exec("INSERT INTO sqlite_sequence (name, seq) VALUES ('request_logs', 19998)");
    database.exec(
      "INSERT INTO request_logs (id, request_id, method, path, status_code, duration_ms, created_at) VALUES (5, 'old', 'GET', '/', 200, 1, 'x')",
    );
    const remaining = () =>
      (database.prepare("SELECT id FROM request_logs").all() as { id: number }[]).map(
        (row) => row.id,
      );

    requests.record?.(entry(1));
    expect(remaining()).toContain(5);

    requests.record?.(entry(2));
    expect(remaining()).not.toContain(5);
    expect(remaining()).toHaveLength(2);
  });
});
