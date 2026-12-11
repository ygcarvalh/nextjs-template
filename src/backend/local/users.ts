import "server-only";
import type { Database } from "@/backend/local/database";
import type { UserRead } from "@/features/auth/types";

export interface UserRow extends UserRead {
  password_hash: string;
}

export function findUserByEmail(database: Database, email: string): UserRow | undefined {
  return database.prepare("SELECT * FROM users WHERE email = ?").get(email) as unknown as
    | UserRow
    | undefined;
}

export function findUserById(database: Database, id: number): UserRow | undefined {
  return database.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as
    | UserRow
    | undefined;
}
