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

    async add(note, limit) {
      const created: Note = {
        ...note,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      const { changes } = getDatabase()
        .prepare(
          `INSERT INTO notes (id, owner_id, text, created_at)
           SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM notes WHERE owner_id = ?) < ?`,
        )
        .run(
          created.id,
          Number(created.ownerId),
          created.text,
          created.createdAt,
          Number(created.ownerId),
          limit,
        );
      return changes === 0 ? null : created;
    },
  };
}
