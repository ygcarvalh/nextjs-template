import type { NotesRepository } from "@/features/notes/server/notes-repository";
import type { Note } from "@/features/notes/types";

export function createInMemoryNotesRepository(seed: readonly Note[] = []): NotesRepository {
  const notes: Note[] = [...seed];

  return {
    async listByOwner(ownerId) {
      return notes.filter((note) => note.ownerId === ownerId).reverse();
    },

    async add(note, limit) {
      const owned = notes.filter((existing) => existing.ownerId === note.ownerId).length;
      if (owned >= limit) {
        return null;
      }
      const created: Note = {
        ...note,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      notes.push(created);
      return created;
    },
  };
}
