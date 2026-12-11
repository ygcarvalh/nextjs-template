import "server-only";
import type { Database } from "@/backend/local/database";
import { hashPassword, verifyPassword } from "@/backend/local/passwords";
import type { SessionStore } from "@/backend/local/session-store";
import { findUserByEmail, findUserById } from "@/backend/local/users";
import type { SessionProvider } from "@/features/auth/server/session-provider";
import { toSession } from "@/features/auth/types";

let unknownUserHash: Promise<string> | undefined;

function hashForUnknownUser(): Promise<string> {
  unknownUserHash ??= hashPassword("no such user");
  return unknownUserHash;
}

export function createSessionProvider(
  getDatabase: () => Database,
  store: SessionStore,
): SessionProvider {
  return {
    async read() {
      const id = await store.userId();
      const user = id === null ? undefined : findUserById(getDatabase(), id);
      return user ? toSession(user) : null;
    },

    async create({ email, password }) {
      const user = findUserByEmail(getDatabase(), email);
      const matches = await verifyPassword(
        password,
        user?.password_hash ?? (await hashForUnknownUser()),
      );
      if (!user || !matches) {
        return null;
      }
      await store.open(user.id);
      return toSession(user);
    },

    async register({ email, password, name }) {
      const database = getDatabase();
      if (findUserByEmail(database, email)) {
        return { refused: "taken" };
      }
      const hash = await hashPassword(password);
      const { lastInsertRowid } = database
        .prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)")
        .run(email, name ?? null, hash);
      const user = findUserById(database, Number(lastInsertRowid));
      if (!user) {
        return { refused: "unavailable" };
      }
      await store.open(user.id);
      return toSession(user);
    },

    async destroy() {
      await store.close();
    },
  };
}
