import "server-only";
import { apiGet, apiSend } from "@/backend/api/client";
import type { PreferencesStore } from "@/backend/contract";
import { ApiError } from "@/backend/errors";
import { preferencesSchema, type StoredPreferences } from "@/features/preferences/types";

const PATH = "/users/me/preferences";

export const apiPreferences: PreferencesStore = {
  async read() {
    try {
      const parsed = preferencesSchema.safeParse(await apiGet<StoredPreferences>(PATH));
      return parsed.success ? parsed.data : null;
    } catch (error) {
      if (error instanceof ApiError) {
        return null;
      }
      throw error;
    }
  },

  async save(patch) {
    await apiSend<StoredPreferences>("PATCH", PATH, patch);
  },
};
