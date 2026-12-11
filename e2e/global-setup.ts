import { mkdirSync, writeFileSync } from "node:fs";
import { prepareAccount } from "./backend";
import { ACCOUNT_FILE } from "./support";

export default async function globalSetup(): Promise<void> {
  const account = await prepareAccount();
  mkdirSync("test-results", { recursive: true });
  writeFileSync(ACCOUNT_FILE, JSON.stringify(account), "utf8");
}
