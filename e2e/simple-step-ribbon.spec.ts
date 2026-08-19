import { test, expect } from "@playwright/test";

/**
 * Desk progress — boots a bundled sample lesson (no backend) and asserts
 * the Problem Desk chrome is present and the first item is a teach beat.
 */

const LESSON = "/learn/integers-absolute-value";

test.describe("deep-work player — problem desk", () => {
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

  test("boots a bundled lesson on the desk", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("desk-progress")).toHaveText(/1\s*\/\s*\d+/);
    await expect(page.getByRole("heading", { name: /integers/i })).toBeVisible();
  });

  test("the first item is the idea, then Next advances", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/^the idea$/i)).toBeVisible();
    await expect(page.getByTestId("desk-stem")).toBeVisible();

    await expect(async () => {
      await page.getByRole("button", { name: "Next →", exact: true }).click();
      await expect(page.getByTestId("desk-progress")).toHaveText(/2\s*\/\s*\d+/);
    }).toPass({ timeout: 15_000 });
  });

  test("the first paper attempt is the third desk step", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Next →", exact: true }).click();
    await page.getByRole("button", { name: /show solution/i }).click();
    await page.getByRole("button", { name: "Next →", exact: true }).click();
    await expect(page.getByTestId("desk-progress")).toHaveText(/3\s*\/\s*6/);
    await expect(page.getByRole("button", { name: "Got it", exact: true })).toBeVisible();
  });
});
