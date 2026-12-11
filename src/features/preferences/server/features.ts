import "server-only";
import { cache } from "react";
import { env } from "@/env";
import { readPreferences } from "@/features/preferences/server/preferences";
import { ApiError, apiGet } from "@/lib/api-client";
import { type Flag, parseFlags } from "@/lib/flags";

export const enabledFlags = cache(async (): Promise<Set<Flag>> => {
  const preferences = await readPreferences();
  return parseFlags(preferences?.features ?? env.FEATURE_FLAGS);
});

export const followsEnvironment = cache(async (): Promise<boolean> => {
  return (await readPreferences())?.features == null;
});

export const apiFeatures = cache(async (): Promise<Set<string>> => {
  try {
    const answer = await apiGet<{ flags?: unknown }>("/features");
    const flags = Array.isArray(answer?.flags) ? answer.flags : [];
    return new Set(flags.filter((flag): flag is string => typeof flag === "string"));
  } catch (error) {
    if (error instanceof ApiError) {
      return new Set();
    }
    throw error;
  }
});
