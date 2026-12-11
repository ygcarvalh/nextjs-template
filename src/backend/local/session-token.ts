import { createHash } from "node:crypto";
import type { Database } from "@/backend/local/database";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isActiveToken(database: Database, token: string, now = Date.now()): boolean {
  const row = database
    .prepare("SELECT 1 AS found FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .get(hashToken(token), now);
  return row !== undefined;
}
