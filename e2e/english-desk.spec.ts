import { expect, test } from "@playwright/test";

test("unsigned English sitting opens the desk", async ({ page }) => {
  await page.goto("/learn/english-nouns-names");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /nouns/i })).toBeVisible();
  await expect(page.getByText(/^the idea$/i)).toBeVisible();
  await expect(page.locator('[data-desk="english"]')).toBeVisible();
  await expect(page.locator(".bi-es").first()).toBeVisible();
});

test("unsigned numbers sitting opens on the English desk", async ({ page }) => {
  await page.goto("/learn/english-numbers-1-10");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /one to ten/i })).toBeVisible();
  await expect(page.locator('[data-desk="english"]')).toBeVisible();
});

test("unsigned was/were sitting opens on the English desk", async ({ page }) => {
  await page.goto("/learn/english-was-were");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /^was \/ were$/i })).toBeVisible();
  await expect(page.locator('[data-desk="english"]')).toBeVisible();
});
