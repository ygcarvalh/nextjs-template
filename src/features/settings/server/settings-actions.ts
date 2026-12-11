"use server";

import { redirect } from "next/navigation";
import { backend } from "@/backend";
import { destroySession } from "@/features/auth/server/session";

export async function deactivateAccount(): Promise<void> {
  await backend.account.deleteAccount();
  await destroySession();
  redirect("/");
}
