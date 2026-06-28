import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

test.describe("B247 simple mode Today dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await seedBase(page, { uiMode: "simple" });
    await page.setViewportSize(DESKTOP_VIEWPORT);
  });

  test("simple mode hides SAT and college focus cards on Today", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator("h1").filter({ hasText: "What do you want to build today?" }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("group", { name: "Today's study focus" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "SAT focus" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "College deadlines" })).toHaveCount(0);
    await expect(page.getByText(/Today's minimum/i)).toHaveCount(0);
  });
});
