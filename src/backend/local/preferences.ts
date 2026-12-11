import "server-only";
import type { PreferencesStore } from "@/backend/contract";
import { ApiError } from "@/backend/errors";
import type { Database } from "@/backend/local/database";
import type { SessionStore } from "@/backend/local/session-store";
import {
  DEFAULT_PREFERENCES,
  preferencesSchema,
  type StoredPreferences,
} from "@/features/preferences/types";

const UNPROCESSABLE = 422;

const DEFAULTS: StoredPreferences = {
  locale: DEFAULT_PREFERENCES.locale,
  theme: DEFAULT_PREFERENCES.theme,
  show_request_id: DEFAULT_PREFERENCES.showRequestId,
  features: DEFAULT_PREFERENCES.features,
};

const patchSchema = preferencesSchema.partial();

interface PreferencesRow {
  locale: string;
  theme: StoredPreferences["theme"];
  show_request_id: number;
  features: string | null;
}

export function createPreferences(
  getDatabase: () => Database,
  store: SessionStore,
): PreferencesStore {
  return {
    async read() {
      const id = await store.userId();
      if (id === null) {
        return null;
      }
      const row = getDatabase()
        .prepare(
          "SELECT locale, theme, show_request_id, features FROM preferences WHERE user_id = ?",
        )
        .get(id) as unknown as PreferencesRow | undefined;
      return row ? { ...row, show_request_id: row.show_request_id === 1 } : DEFAULTS;
    },

    async save(patch) {
      const id = await store.userId();
      if (id === null) {
        throw new ApiError(401, "Authentication required", null);
      }
      const parsed = patchSchema.safeParse(patch);
      if (!parsed.success) {
        throw new ApiError(UNPROCESSABLE, "Invalid preferences", null);
      }

      const current = (await this.read()) ?? DEFAULTS;
      const next = { ...current, ...parsed.data };
      getDatabase()
        .prepare(
          `INSERT INTO preferences (user_id, locale, theme, show_request_id, features)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (user_id) DO UPDATE SET locale = excluded.locale, theme = excluded.theme,
             show_request_id = excluded.show_request_id, features = excluded.features`,
        )
        .run(id, next.locale, next.theme, next.show_request_id ? 1 : 0, next.features);
    },
  };
}
