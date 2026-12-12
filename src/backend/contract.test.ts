import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/backend/errors";
import type { NotesRepository } from "@/features/notes/server/notes-repository";
import type { StoredPreferences } from "@/features/preferences/types";
import { localBackend } from "../../test/local-backend";

const NOTE_LIMIT = 50;

const fakeApi = vi.hoisted(() => ({ reset: () => {} }));

vi.mock("@/backend/api/client", () => {
  const defaults = { locale: "en-US", theme: "system", show_request_id: true, features: null };
  let preferences: Record<string, unknown> = { ...defaults };
  let notes: Record<string, unknown>[] = [];

  fakeApi.reset = () => {
    preferences = { ...defaults };
    notes = [];
  };

  return {
    apiGet: async (path: string) => (path === "/notes" ? [...notes].reverse() : preferences),
    apiSend: async (_method: string, path: string, body: Record<string, unknown>) => {
      if (path === "/notes") {
        if (notes.length >= 50) {
          throw new ApiError(409, "limit", null);
        }
        const note = {
          id: crypto.randomUUID(),
          owner_id: 7,
          text: body.text,
          created_at: new Date().toISOString(),
        };
        notes.push(note);
        return note;
      }
      preferences = { ...preferences, ...body };
      return preferences;
    },
  };
});

const { apiNotes } = await import("@/backend/api/notes");
const { apiPreferences } = await import("@/backend/api/preferences");

interface Subject {
  notes: NotesRepository;
  preferences: {
    read(): Promise<StoredPreferences | null>;
    save(patch: Partial<StoredPreferences>): Promise<void>;
  };
  ownerId: string;
}

const backends: { name: string; subject: () => Promise<Subject> }[] = [
  {
    name: "local",
    subject: async () => {
      const harness = await localBackend();
      const { userId } = await harness.signUp();
      return { notes: harness.notes, preferences: harness.preferences, ownerId: userId };
    },
  },
  {
    name: "api",
    subject: async () => {
      fakeApi.reset();
      return { notes: apiNotes, preferences: apiPreferences, ownerId: "7" };
    },
  },
];

describe.each(backends)("the $name backend keeps the same promises", ({ subject }) => {
  it("lists notes newest first, shaped the same", async () => {
    const { notes, ownerId } = await subject();

    await notes.add({ ownerId, text: "first" }, NOTE_LIMIT);
    await notes.add({ ownerId, text: "second" }, NOTE_LIMIT);

    const listed = await notes.listByOwner(ownerId);
    expect(listed.map((note) => note.text)).toEqual(["second", "first"]);
    expect(listed[0]).toEqual({
      id: expect.any(String),
      ownerId,
      text: "second",
      createdAt: expect.any(String),
    });
  });

  it("answers null instead of storing a note past the limit", async () => {
    const { notes, ownerId } = await subject();
    for (let index = 0; index < NOTE_LIMIT; index += 1) {
      await notes.add({ ownerId, text: `note ${index}` }, NOTE_LIMIT);
    }

    await expect(notes.add({ ownerId, text: "one too many" }, NOTE_LIMIT)).resolves.toBeNull();
    await expect(notes.listByOwner(ownerId)).resolves.toHaveLength(NOTE_LIMIT);
  });

  it("starts from the defaults and changes only what a save names", async () => {
    const { preferences } = await subject();

    await preferences.save({ theme: "dark" });
    await preferences.save({ show_request_id: false });

    await expect(preferences.read()).resolves.toEqual({
      locale: "en-US",
      theme: "dark",
      show_request_id: false,
      features: null,
    });
  });

  it("can hand the feature list back to the environment", async () => {
    const { preferences } = await subject();
    await preferences.save({ features: "notes" });

    await preferences.save({ features: null });

    await expect(preferences.read()).resolves.toMatchObject({ features: null });
  });
});
