import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { backend } from "@/backend";
import {
  type ChromePreferences,
  parseChromePreferences,
  serializeChromePreferences,
} from "@/features/preferences/preferences-cookie";
import {
  DEFAULT_PREFERENCES,
  type Preferences,
  type StoredPreferences,
} from "@/features/preferences/types";
import { parseLocale } from "@/i18n/locale";
import { LOCALE_COOKIE, PREFERENCES_COOKIE, preferenceCookieOptions } from "@/lib/cookies";

function fromApi(stored: StoredPreferences): Preferences {
  return {
    locale: parseLocale(stored.locale) ?? DEFAULT_PREFERENCES.locale,
    theme: stored.theme,
    showRequestId: stored.show_request_id,
    features: stored.features,
  };
}

export const readPreferences = cache(async (): Promise<Preferences | null> => {
  const stored = await backend.preferences.read();
  return stored ? fromApi(stored) : null;
});

export async function savePreferences(patch: Partial<StoredPreferences>): Promise<void> {
  await backend.preferences.save(patch);
}

export async function adoptStoredPreferences(): Promise<void> {
  const preferences = await readPreferences();
  if (!preferences) {
    return;
  }
  const jar = await cookies();
  jar.set(LOCALE_COOKIE, preferences.locale, preferenceCookieOptions);
  jar.set(
    PREFERENCES_COOKIE,
    serializeChromePreferences({
      theme: preferences.theme,
      showRequestId: preferences.showRequestId,
    }),
    preferenceCookieOptions,
  );
}

export async function rememberChromePreference(patch: Partial<ChromePreferences>): Promise<void> {
  const jar = await cookies();
  const current = parseChromePreferences(jar.get(PREFERENCES_COOKIE)?.value);
  jar.set(
    PREFERENCES_COOKIE,
    serializeChromePreferences({ ...current, ...patch }),
    preferenceCookieOptions,
  );
}

export async function readChromePreferences(): Promise<ChromePreferences> {
  return parseChromePreferences((await cookies()).get(PREFERENCES_COOKIE)?.value);
}
