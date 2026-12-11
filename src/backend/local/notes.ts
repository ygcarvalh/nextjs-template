import "server-only";
import type { Database } from "@/backend/local/database";
import type { NotesRepository } from "@/features/notes/server/notes-repository";
import type { Note } from "@/features/notes/types";

interface NoteRow {
  id: string;
  owner_id: number;
  text: string;
  created_at: string;
}

function toNote(row: NoteRow): Note {
  return { id: row.id, ownerId: String(row.owner_id), text: row.text, createdAt: row.created_at };
}

export function createNotes(getDatabase: () => Database): NotesRepository {
  return {
    async listByOwner(ownerId) {
      const rows = getDatabase()
        .prepare("SELECT * FROM notes WHERE owner_id = ? ORDER BY rowid DESC")
        .all(Number(ownerId)) as unknown as NoteRow[];
      return rows.map(toNote);
    },

    async countByOwner(ownerId) {
      const row = getDatabase()
        .prepare("SELECT COUNT(*) AS total FROM notes WHERE owner_id = ?")
        .get(Number(ownerId)) as { total: number };
      return row.total;
    },

    async add(note) {
      const created: Note = {
        ...note,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      getDatabase()
        .prepare("INSERT INTO notes (id, owner_id, text, created_at) VALUES (?, ?, ?, ?)")
        .run(created.id, Number(created.ownerId), created.text, created.createdAt);
      return created;
    },
  };
}
