import { expect, test } from "@playwright/test";
import { ready, submitUntil } from "../support";

test("saves a name and shows it again after a reload", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);

  const name = `Ada ${test.info().testId.slice(0, 6)}`;
  const profile = page.locator("form").filter({ has: page.getByLabel("Name") });
  const save = profile.getByRole("button", { name: "Save" });
  await expect(save).toBeEnabled();
  await page.getByLabel("Name").fill(name);
  await save.click();
  await expect(profile.getByRole("status")).toContainText("Saved");

  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue(name);
});

test("refuses two new passwords that disagree", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);

  const form = page.locator("form").filter({ has: page.getByLabel("Current password") });
  const change = form.getByRole("button", { name: "Change password" });
  await expect(change).toBeEnabled();
  await page.getByLabel("Current password").fill("whatever-it-is");
  await page.getByLabel("New password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm new password").fill("a-different-password");
  await change.click();

  await expect(form.getByRole("alert")).toContainText("do not match");
});

test("remembers the toast reference setting across a reload", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);
  const toggle = page.getByRole("switch", { name: /correlation id/i });
  const before = await toggle.getAttribute("aria-checked");
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/settings"),
  );

  await submitUntil(
    () => toggle.click(),
    () => expect(toggle).not.toHaveAttribute("aria-checked", before ?? "", { timeout: 6000 }),
  );

  await saved;
  await page.goto("/settings");
  await expect(page.getByRole("switch", { name: /correlation id/i })).not.toHaveAttribute(
    "aria-checked",
    before ?? "",
  );
});

test("switches the language and the whole screen follows", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);

  await submitUntil(
    async () => {
      await page.getByRole("button", { name: "Language" }).click();
      await page.getByRole("menuitem", { name: "Português" }).click();
    },
    () => expect(page.getByRole("heading", { name: "Ajustes" })).toBeVisible({ timeout: 6000 }),
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Ajustes" })).toBeVisible();

  await submitUntil(
    async () => {
      await page.getByRole("button", { name: "Idioma" }).click();
      await page.getByRole("menuitem", { name: "English" }).click();
    },
    () => expect(page.getByRole("heading", { name: "Settings" })).toBeVisible({ timeout: 6000 }),
  );
});

test("turning notes off hides it everywhere and sends the user to settings", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);

  await page.getByRole("switch", { name: "notes" }).click();
  await expect(page.getByText("This account has its own list")).toBeVisible();

  await page.goto("/notes");
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("link", { name: "Notes" })).toHaveCount(0);
  expect((await page.request.get("/api/notes")).status()).toBe(404);

  await page.getByRole("button", { name: "Follow the environment again" }).click();
  await expect(page.getByText("follows the environment's list")).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
});
