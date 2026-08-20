import { expect, test } from "@playwright/test";

test("unsigned English sitting opens the desk", async ({ page }) => {
  await page.goto("/learn/english-nouns-names");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /nouns/i })).toBeVisible();
  await expect(page.getByText(/^the idea$/i)).toBeVisible();
  await expect(page.locator('[data-desk="english"]')).toBeVisible();
  await expect(page.locator(".bi-es").first()).toBeVisible();
});
