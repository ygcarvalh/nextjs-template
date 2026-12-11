import "server-only";
import { apiGet } from "@/backend/api/client";
import { ApiError } from "@/backend/errors";

export async function apiServed(): Promise<Set<string>> {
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
}
