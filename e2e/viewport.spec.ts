import { expect, test } from "@playwright/test";

/**
 * Measured viewport passes (not reasoned): no horizontal overflow and the
 * primary action stays visible at 375px mobile and 1280px desktop.
 */
async function assertNoOverflow(
  page: import("@playwright/test").Page,
) {
  const overflow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(
    overflow.scroll,
    `horizontal overflow: scrollWidth ${overflow.scroll} > innerWidth ${overflow.inner}`,
  ).toBeLessThanOrEqual(overflow.inner + 1);
}

test.describe("viewports", () => {
  for (const [name, size] of [
    ["mobile 375", { width: 375, height: 800 }],
    ["desktop 1280", { width: 1280, height: 800 }],
  ] as const) {
    test(`${name}: home, map, desk, notes, review, settings hold`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/today");
      await expect(page).toHaveURL(/\/today/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("link", { name: /start|take|begin/i }).first()).toBeVisible();
      await assertNoOverflow(page);

      await page.goto("/map");
      await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
      await assertNoOverflow(page);

      await page.goto("/learn/prep-proportions");
      await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
      await assertNoOverflow(page);

      await page.goto("/learn/prep-fractions-parts-line");
      await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId("outline-proceed")).toBeVisible();
      await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
      await assertNoOverflow(page);

      await page.goto("/notebook");
      await expect(page.getByRole("heading", { name: /mathematical codex/i })).toBeVisible();
      await assertNoOverflow(page);

      await page.goto("/review");
      await expect(page.getByRole("heading", { name: /all caught up|quick review/i })).toBeVisible();
      await assertNoOverflow(page);

      await page.goto("/settings");
      await expect(page.getByRole("heading", { name: /preferences/i })).toBeVisible();
      await assertNoOverflow(page);

      await page.goto("/labs");
      await expect(page.getByRole("heading", { name: "Concept Labs" })).toBeVisible();
      await assertNoOverflow(page);
    });
  }
});
