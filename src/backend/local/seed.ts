import "server-only";
import { DEMO_ACCOUNT, DEMO_NOTES, DEMO_REQUESTS } from "@/backend/demo";
import { type Database, database } from "@/backend/local/database";
import { createNotes } from "@/backend/local/notes";
import { hashPassword } from "@/backend/local/passwords";
import { createRequests } from "@/backend/local/requests";
import { findUserByEmail } from "@/backend/local/users";

export async function seedDemoData(getDatabase: () => Database = database): Promise<void> {
  const connection = getDatabase();
  if (findUserByEmail(connection, DEMO_ACCOUNT.email)) {
    return;
  }

  const { lastInsertRowid } = connection
    .prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)")
    .run(DEMO_ACCOUNT.email, DEMO_ACCOUNT.name, await hashPassword(DEMO_ACCOUNT.password));

  const notes = createNotes(getDatabase);
  for (const text of DEMO_NOTES) {
    await notes.add({ ownerId: String(lastInsertRowid), text }, DEMO_NOTES.length);
  }

  const requests = createRequests(getDatabase);
  for (const entry of DEMO_REQUESTS) {
    requests.record?.(entry);
  }
}
