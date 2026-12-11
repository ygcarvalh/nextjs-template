import "server-only";
import { cache } from "react";
import { backend } from "@/backend";
import type { SessionProvider } from "@/features/auth/server/session-provider";
import type { Credentials, Registration } from "@/features/auth/types";

const provider: SessionProvider = backend.session;

export const getSession = cache(() => provider.read());

export function createSession(credentials: Credentials) {
  return provider.create(credentials);
}

export function registerAccount(registration: Registration) {
  return provider.register(registration);
}

export function destroySession() {
  return provider.destroy();
}
