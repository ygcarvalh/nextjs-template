import "server-only";
import type { Backend } from "@/backend/contract";
import { createAccount } from "@/backend/local/account";
import { database } from "@/backend/local/database";
import { createNotes } from "@/backend/local/notes";
import { createPreferences } from "@/backend/local/preferences";
import { createRequests } from "@/backend/local/requests";
import { createSessionProvider } from "@/backend/local/session";
import { createSessionStore } from "@/backend/local/session-store";

const store = createSessionStore(database);

export const backend: Backend = {
  session: createSessionProvider(database, store),
  account: createAccount(database, store),
  preferences: createPreferences(database, store),
  requests: createRequests(database),
  served: async () => new Set(["request-log"]),
  notes: createNotes(database),
};
