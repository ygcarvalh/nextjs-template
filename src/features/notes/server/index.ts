import "server-only";
import { backend } from "@/backend";
import { createNotesService } from "@/features/notes/server/notes-service";

export type { NewNote, NotesRepository } from "@/features/notes/server/notes-repository";
export {
  type CreateNoteResult,
  createNotesService,
  MAX_NOTES_PER_OWNER,
  type NotesService,
} from "@/features/notes/server/notes-service";

export const notesService = createNotesService(backend.notes);
