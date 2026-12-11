import "server-only";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { backendEnv } from "@/backend/local/env";

const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))
  );
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE preferences (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    locale TEXT NOT NULL DEFAULT 'en-US',
    theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
    show_request_id INTEGER NOT NULL DEFAULT 1,
    features TEXT
  );
  CREATE TABLE notes (
    id TEXT PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX notes_by_owner ON notes (owner_id);
  CREATE TABLE request_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    duration_ms REAL NOT NULL,
    created_at TEXT NOT NULL
  );
  `,
];

export type Database = DatabaseSync;

export function createDatabase(path: string): Database {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const database = new DatabaseSync(path);
  database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const row = database.prepare("PRAGMA user_version").get() as { user_version: number };
  MIGRATIONS.slice(row.user_version).forEach((migration, offset) => {
    database.exec("BEGIN");
    database.exec(migration);
    database.exec(`PRAGMA user_version = ${row.user_version + offset + 1}`);
    database.exec("COMMIT");
  });

  return database;
}

const shared = globalThis as typeof globalThis & { __localDatabase?: Database };

export function database(): Database {
  shared.__localDatabase ??= createDatabase(backendEnv.DATABASE_PATH);
  return shared.__localDatabase;
}
