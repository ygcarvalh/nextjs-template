import { vi } from "vitest";
import { cookieJar, type Jar, mockNextHeaders } from "./next-headers";

export const PASSWORD = "correct horse battery";

export async function localBackend() {
  vi.resetModules();
  const jar: Jar = cookieJar();
  mockNextHeaders(jar);

  const { createDatabase } = await import("@/backend/local/database");
  const database = createDatabase(":memory:");
  const getDatabase = () => database;

  const { createSessionStore } = await import("@/backend/local/session-store");
  const { createSessionProvider } = await import("@/backend/local/session");
  const { createAccount } = await import("@/backend/local/account");
  const { createPreferences } = await import("@/backend/local/preferences");
  const { createNotes } = await import("@/backend/local/notes");
  const { createRequests } = await import("@/backend/local/requests");

  const store = createSessionStore(getDatabase);
  const session = createSessionProvider(getDatabase, store);

  async function signUp(email = "ada@example.com", name = "Ada") {
    const result = await session.register({ email, password: PASSWORD, name });
    if ("refused" in result) {
      throw new Error(`could not register ${email}`);
    }
    return result;
  }

  return {
    jar,
    database,
    store,
    session,
    signUp,
    account: createAccount(getDatabase, store),
    preferences: createPreferences(getDatabase, store),
    notes: createNotes(getDatabase),
    requests: createRequests(getDatabase),
  };
}
