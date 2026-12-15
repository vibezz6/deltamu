import { expect, test } from "@playwright/test";
import { openClassicDesk } from "./classicDesk";
import { walkDesk } from "./deskWalk";

test("unsigned review is empty until a miss", async ({ page }) => {
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: /all caught up|memory queue caught up/i })).toBeVisible();
  await expect(page.getByTestId("desk-stem")).toHaveCount(0);
  await expect(page.getByText(/preview —/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /a second look/i })).toHaveCount(0);
  await expect(page.getByText(/what you.?ve been working on/i)).toHaveCount(0);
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

  await walkDesk(page, { path: "/learn/prep-whole-numbers", answers: ["6"] });
  await expect(page.getByRole("heading", { name: /that.?s the sitting/i })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole("button", { name: /^done$/i }).click();
  await expect(page).toHaveURL(/\/today/, { timeout: 15_000 });
  await openClassicDesk(page);
  await expect(page.getByTestId("continue-cta")).toHaveAttribute("href", "/review");

  await page.goto("/review");
  await expect(page.getByTestId("desk-stem")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("desk-stem")).toContainText(/value of the digit/i);
  await expect(page.getByText(/work this on paper/i)).toBeVisible();

  await page.getByRole("button", { name: /show solution/i }).click();
  await page.getByRole("button", { name: /got it now/i }).click();
  await expect(page.getByText(/that.?s the set/i)).toBeVisible();

  await page.goto("/review");
  await expect(page.getByRole("heading", { name: /all caught up|memory queue caught up/i })).toBeVisible();
  await expect(page.getByTestId("desk-stem")).toHaveCount(0);
});
