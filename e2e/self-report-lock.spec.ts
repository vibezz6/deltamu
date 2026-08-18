import { test, expect, type Page } from "@playwright/test";

const LESSON = "/learn/integers-absolute-value";

async function walkToFirstAttempt(page: Page): Promise<void> {
  await page.goto(LESSON);
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

  // 3 teach beats
  for (let i = 0; i < 3; i++) {
    const next = page.getByRole("button", { name: "Next →", exact: true });
    await expect(next).toBeVisible({ timeout: 10_000 });
    await next.click();
  }

  // 3 worked examples
  for (let i = 0; i < 3; i++) {
    const show = page.getByRole("button", { name: /show solution/i });
    await expect(show).toBeVisible({ timeout: 10_000 });
    await show.click();
    await page.getByRole("button", { name: "Next →", exact: true }).click();
  }

  await expect(page.getByRole("button", { name: "Got it", exact: true })).toBeVisible();
}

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
