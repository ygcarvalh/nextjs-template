import "server-only";
import { cache } from "react";
import { backend } from "@/backend";
import { env } from "@/env";
import { readPreferences } from "@/features/preferences/server/preferences";
import { type Flag, parseFlags } from "@/lib/flags";

export const enabledFlags = cache(async (): Promise<Set<Flag>> => {
  const preferences = await readPreferences();
  return parseFlags(preferences?.features ?? env.FEATURE_FLAGS);
});

export const followsEnvironment = cache(async (): Promise<boolean> => {
  return (await readPreferences())?.features == null;
});

export const servedFeatures = cache(() => backend.served());
