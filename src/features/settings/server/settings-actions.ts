"use server";

import { redirect } from "next/navigation";
import { backend } from "@/backend";
import { ApiError } from "@/backend/errors";
import { destroySession } from "@/features/auth/server/session";
import { getDictionary } from "@/i18n/server";
import type { FormState } from "@/lib/form-state";

const FORBIDDEN = 403;

export async function deactivateAccount(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");

  try {
    await backend.account.deleteAccount(password);
  } catch (error) {
    if (error instanceof ApiError && error.status === FORBIDDEN) {
      return { error: (await getDictionary()).settings.wrongPassword };
    }
    throw error;
  }

  await destroySession();
  redirect("/");
}
