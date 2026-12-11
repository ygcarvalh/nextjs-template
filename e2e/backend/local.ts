import { rmSync } from "node:fs";
import { chromium } from "@playwright/test";
import { type Account, baseURL, credentialsFromEnv, submitUntil } from "../support";

const DATABASE_PATH = "test-results/e2e.db";

export const serverEnv = { DATABASE_PATH };

async function register(): Promise<Account> {
  const account = {
    email: `e2e-${Date.now().toString(36)}@example.com`,
    password: `E2e-${Math.random().toString(36).slice(2)}-password`,
  };

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    await page.goto("/register");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByLabel("Repeat password").fill(account.password);
    await submitUntil(
      () => page.getByRole("button", { name: "Create account" }).click(),
      () => page.waitForURL("**/notes", { timeout: 6000 }),
    );
  } finally {
    await browser.close();
  }

  return account;
}

export async function prepareAccount(): Promise<Account> {
  return credentialsFromEnv() ?? (await register());
}

export async function removeAccount(_account: Account): Promise<void> {
  for (const suffix of ["", "-wal", "-shm"]) {
    rmSync(`${DATABASE_PATH}${suffix}`, { force: true });
  }
}
