import { expect, test } from "@playwright/test";

test("review preview is a desk stem, not a dashboard essay", async ({ page }) => {
  await page.goto("/review");
  await expect(page.getByTestId("desk-stem")).toBeVisible();
  await expect(page.getByText(/work this on paper/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: /a second look/i })).toHaveCount(0);
});
