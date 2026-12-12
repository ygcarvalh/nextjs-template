import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/backend/errors";

const { apiGet, apiSend } = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }));

vi.mock("@/backend/api/client", () => ({ apiGet, apiSend }));

const { apiNotes } = await import("@/backend/api/notes");

const wire = { id: "n1", owner_id: 7, text: "hello", created_at: "2026-12-12T10:00:00Z" };
const note = { id: "n1", ownerId: "7", text: "hello", createdAt: "2026-12-12T10:00:00Z" };

describe("apiNotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists the notes the api returns, in its order", async () => {
    apiGet.mockResolvedValue([wire]);

    await expect(apiNotes.listByOwner("7")).resolves.toEqual([note]);
    expect(apiGet).toHaveBeenCalledWith("/notes");
  });

  it("reads the integer ids a database api hands out", async () => {
    apiGet.mockResolvedValue([{ ...wire, id: 42 }]);

    await expect(apiNotes.listByOwner("7")).resolves.toEqual([{ ...note, id: "42" }]);
  });

  it("refuses a reply that is not a list of notes", async () => {
    apiGet.mockResolvedValue([{ id: "n1" }]);

    await expect(apiNotes.listByOwner("7")).rejects.toMatchObject({ status: 502 });
  });

  it("posts the text and returns the stored note", async () => {
    apiSend.mockResolvedValue(wire);

    await expect(apiNotes.add({ ownerId: "7", text: "hello" }, 50)).resolves.toEqual(note);
    expect(apiSend).toHaveBeenCalledWith("POST", "/notes", { text: "hello" });
  });

  it("returns nothing when the api says the limit is reached", async () => {
    apiSend.mockRejectedValue(new ApiError(409, "limit", null));

    await expect(apiNotes.add({ ownerId: "7", text: "hello" }, 50)).resolves.toBeNull();
  });

  it("passes any other refusal on", async () => {
    apiSend.mockRejectedValue(new ApiError(503, "down", "abc-123"));

    await expect(apiNotes.add({ ownerId: "7", text: "hello" }, 50)).rejects.toMatchObject({
      status: 503,
    });
  });
});
