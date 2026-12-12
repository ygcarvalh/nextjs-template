import type { Note } from "@/features/notes/types";

export type NewNote = Pick<Note, "ownerId" | "text">;

export interface NotesRepository {
  listByOwner(ownerId: string): Promise<Note[]>;
  add(note: NewNote, limit: number): Promise<Note | null>;
}
