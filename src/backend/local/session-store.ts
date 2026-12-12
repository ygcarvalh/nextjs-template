import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Database } from "@/backend/local/database";
import {
  SESSION_COOKIE,
  SESSION_LIFETIME_SECONDS,
  sessionCookieOptions,
} from "@/backend/local/session-cookie";
import { hashToken } from "@/backend/local/session-token";

export interface SessionStore {
  userId(): Promise<number | null>;
  open(userId: number): Promise<void>;
  close(): Promise<void>;
  closeOthers(userId: number): Promise<void>;
}

export function createSessionStore(getDatabase: () => Database): SessionStore {
  async function presented(): Promise<string | null> {
    return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
  }

  return {
    async userId() {
      const token = await presented();
      if (!token) {
        return null;
      }
      const row = getDatabase()
        .prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?")
        .get(hashToken(token), Date.now()) as { user_id: number } | undefined;
      return row?.user_id ?? null;
    },

    async open(userId) {
      const token = randomBytes(32).toString("base64url");
      getDatabase().prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
      getDatabase()
        .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
        .run(hashToken(token), userId, Date.now() + SESSION_LIFETIME_SECONDS * 1000);
      (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
    },

    async close() {
      const token = await presented();
      if (token) {
        getDatabase().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
      }
      (await cookies()).delete(SESSION_COOKIE);
    },

    async closeOthers(userId) {
      const token = await presented();
      getDatabase()
        .prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?")
        .run(userId, token ? hashToken(token) : "");
    },
  };
}
