import { existsSync, readFileSync, rmSync } from "node:fs";
import { removeAccount } from "./backend";
import { ACCOUNT_FILE, type Account } from "./support";

export default async function globalTeardown(): Promise<void> {
  if (process.env.E2E_EMAIL || !existsSync(ACCOUNT_FILE)) {
    return;
  }

  await removeAccount(JSON.parse(readFileSync(ACCOUNT_FILE, "utf8")) as Account);
  rmSync(ACCOUNT_FILE, { force: true });
}
