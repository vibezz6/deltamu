import { test, expect } from "@playwright/test";
import { walkToFirstAttempt } from "./deskWalk";

test.describe("deep-work player — WI-1 self-report lock", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith("simplework_desk_cursor")) localStorage.removeItem(key);
        }
      } catch {
        /* ignore */
      }
    });
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("the first attempt verdict locks and the buttons are removed", async ({ page }) => {
    await walkToFirstAttempt(page);

    const gotIt = page.getByRole("button", { name: "Got it", exact: true });
    const missed = page.getByRole("button", { name: "I missed it", exact: true });
    await expect(gotIt).toBeVisible();
    await expect(missed).toBeVisible();

    await missed.click();

    const locked = page.locator("[data-self-report-locked]");
    await expect(locked).toHaveCount(1);
    await expect(locked).toContainText(/you marked:/i);
    await expect(locked).toContainText(/missed it/i);

    await expect(gotIt).toHaveCount(0);
    await expect(missed).toHaveCount(0);
    await expect(locked).toHaveCount(1);
  });
});
