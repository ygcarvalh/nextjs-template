import { describe, expect, it } from "vitest";
import { DEMO_ACCOUNT, DEMO_NOTES, DEMO_REQUESTS } from "@/backend/demo";
import { localBackend } from "../../../test/local-backend";

async function seeded() {
  const harness = await localBackend();
  const { seedDemoData } = await import("@/backend/local/seed");
  await seedDemoData(() => harness.database);
  return { ...harness, seedDemoData };
}

describe("the demo seed", () => {
  it("creates an account that can sign in", async () => {
    const { session } = await seeded();

    await expect(
      session.create({ email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password }),
    ).resolves.toMatchObject({ email: DEMO_ACCOUNT.email, name: DEMO_ACCOUNT.name });
  });

  it("fills the notes and the request log", async () => {
    const { notes, requests, session } = await seeded();
    const user = await session.create({
      email: DEMO_ACCOUNT.email,
      password: DEMO_ACCOUNT.password,
    });

    await expect(notes.listByOwner(user?.userId ?? "")).resolves.toHaveLength(DEMO_NOTES.length);
    const page = await requests.list({ outcome: null, path: null, requestId: null, cursor: null });
    expect(page?.items).toHaveLength(DEMO_REQUESTS.length);
  });

  it("changes nothing the second time", async () => {
    const { database, seedDemoData } = await seeded();

    await seedDemoData(() => database);

    expect(database.prepare("SELECT * FROM users").all()).toHaveLength(1);
    expect(database.prepare("SELECT * FROM notes").all()).toHaveLength(DEMO_NOTES.length);
    expect(database.prepare("SELECT * FROM request_logs").all()).toHaveLength(DEMO_REQUESTS.length);
  });
});
