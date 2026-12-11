import "server-only";
import { apiAccount } from "@/backend/api/account";
import { apiPreferences } from "@/backend/api/preferences";
import { apiRequests } from "@/backend/api/requests";
import { apiServed } from "@/backend/api/served";
import { apiSessionProvider } from "@/backend/api/session";
import type { Backend } from "@/backend/contract";
import { createInMemoryNotesRepository } from "@/features/notes/server/in-memory-notes-repository";

export const backend: Backend = {
  session: apiSessionProvider,
  account: apiAccount,
  preferences: apiPreferences,
  requests: apiRequests,
  served: apiServed,
  notes: createInMemoryNotesRepository(),
};
