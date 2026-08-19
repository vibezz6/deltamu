import { expect, test } from "@playwright/test";

test("unsigned English sitting opens the desk", async ({ page }) => {
  await page.goto("/learn/english-sounds-spanish-misses");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /sounds spanish does not have/i })).toBeVisible();
  await expect(page.getByText(/^the idea$/i)).toBeVisible();
});
