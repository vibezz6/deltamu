import { test, expect, type Page } from "@playwright/test";

const LESSON = "/learn/integers-absolute-value";

async function clickNext(page: Page) {
  await page.getByRole("button", { name: "Next →", exact: true }).click();
}

async function walkDesk(page: Page) {
  await page.goto(LESSON);
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

  for (let i = 0; i < 3; i++) {
    await expect(page.getByRole("button", { name: "Next →", exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await clickNext(page);
  }

  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: /show solution/i }).click();
    await clickNext(page);
  }

  // 2 try + 2 static reps
  for (let i = 0; i < 4; i++) {
    await expect(page.getByRole("button", { name: "Got it", exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: "Got it", exact: true }).click();
    await clickNext(page);
  }

  const answers = ["9", "4"] as const;
  for (const answer of answers) {
    await page.getByRole("radio", { name: answer, exact: true }).click();
    await page.getByRole("button", { name: /^check$/i }).click();
    await clickNext(page);
  }
}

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

    await expect(page.getByText(/session saved/i)).toBeVisible({ timeout: 10_000 });
    const finish = page.getByRole("button", { name: /^done$/i });
    await expect(finish).toBeEnabled();
    await finish.click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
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
