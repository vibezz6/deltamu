import { test, expect } from "@playwright/test";
import { walkDesk } from "./deskWalk";

const LESSON = "/learn/integers-absolute-value";

test.describe("deep-work player — full session", () => {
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

  test("walks the desk and can finish without a jot", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page);

    await expect(page.getByRole("heading", { name: /that.?s the sitting/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/\d+ of \d+ checks/i)).toHaveCount(0);
    await expect(page.getByText(/%/)).toHaveCount(0);
    const next = page.getByTestId("next-lesson");
    await expect(next).toBeVisible();
    await next.click();
    await expect(page).toHaveURL(/\/learn\/multiply-divide-integers/, { timeout: 15_000 });
  });

  test("pause dialog is honest about device save vs account finish", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: /^pause$/i }).click();
    const dialog = page.getByRole("dialog", { name: /pause/i });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/this item is saved/i);
    await expect(dialog.getByRole("button", { name: /^leave$/i })).toBeVisible();
    await dialog.getByRole("button", { name: /keep going/i }).click();
    await expect(dialog).toHaveCount(0);
  });
});
