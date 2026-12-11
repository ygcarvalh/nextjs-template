import "server-only";
import { DEMO_ACCOUNT } from "@/backend/demo";
import { env } from "@/env";

export async function seedDemoData(): Promise<void> {
  await fetch(`${env.API_URL}/users`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(DEMO_ACCOUNT),
    signal: AbortSignal.timeout(env.API_TIMEOUT_MS),
  }).catch(() => undefined);
}
