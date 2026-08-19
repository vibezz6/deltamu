import { expect, test, type Page } from "@playwright/test";

const LESSON = "/learn/integers-absolute-value";

async function clickNext(page: Page) {
  await page.getByRole("button", { name: "Next →", exact: true }).click();
}

async function walkToClose(page: Page, firstCheck: string) {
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

  for (let i = 0; i < 4; i++) {
    await expect(page.getByRole("button", { name: "Got it", exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: "Got it", exact: true }).click();
    await clickNext(page);
  }

  await page.getByRole("radio", { name: firstCheck, exact: true }).click();
  await page.getByRole("button", { name: /^check$/i }).click();
  await clickNext(page);
  await page.getByRole("radio", { name: "4", exact: true }).click();
  await page.getByRole("button", { name: /^check$/i }).click();
  await clickNext(page);
  await expect(page.getByText(/session saved/i)).toBeVisible({ timeout: 10_000 });
}

test("unsigned review is empty until a miss", async ({ page }) => {
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: /nothing due/i })).toBeVisible();
  await expect(page.getByTestId("desk-stem")).toHaveCount(0);
  await expect(page.getByText(/preview —/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /a second look/i })).toHaveCount(0);
});

test("unsigned miss lands on review and reschedules", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("simplework_desk_cursor")) localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
  });

  await walkToClose(page, "-9");
  await page.getByRole("button", { name: /^done$/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

  await page.goto("/review");
  await expect(page.getByTestId("desk-stem")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("desk-stem")).toContainText(/equals/i);
  await expect(page.getByText(/work this on paper/i)).toBeVisible();

  await page.getByRole("button", { name: /show solution/i }).click();
  await page.getByRole("button", { name: /got it now/i }).click();
  await expect(page.getByText(/that.?s the set/i)).toBeVisible();

  await page.goto("/review");
  await expect(page.getByRole("heading", { name: /nothing due/i })).toBeVisible();
  await expect(page.getByTestId("desk-stem")).toHaveCount(0);
});
