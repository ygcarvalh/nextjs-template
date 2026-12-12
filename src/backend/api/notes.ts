import "server-only";
import { z } from "zod";
import { apiGet, apiSend } from "@/backend/api/client";
import { ApiError } from "@/backend/errors";
import type { NotesRepository } from "@/features/notes/server/notes-repository";
import type { Note } from "@/features/notes/types";

const LIMIT_REACHED = 409;
const BAD_GATEWAY = 502;

const wireNoteSchema = z.object({
  id: z.union([z.string(), z.number()]),
  owner_id: z.union([z.string(), z.number()]),
  text: z.string(),
  created_at: z.string(),
});

function toNote(raw: unknown): Note {
  const parsed = wireNoteSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(BAD_GATEWAY, "The notes service sent an unexpected reply.", null);
  }
  const { id, owner_id, text, created_at } = parsed.data;
  return { id: String(id), ownerId: String(owner_id), text, createdAt: created_at };
}

export const apiNotes: NotesRepository = {
  async listByOwner() {
    const raw = await apiGet<unknown[]>("/notes");
    return raw.map(toNote);
  },

  async add({ text }) {
    try {
      return toNote(await apiSend<unknown>("POST", "/notes", { text }));
    } catch (error) {
      if (error instanceof ApiError && error.status === LIMIT_REACHED) {
        return null;
      }
      throw error;
    }
  },
};
