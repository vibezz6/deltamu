import { test, expect } from "@playwright/test";
import { walkDesk } from "./deskWalk";

const SLUGS = [
  "points-times-value",
  "legal-tick",
  "size-from-risk",
  "two-to-four",
  "stop-from-prices",
  "r-multiples",
  "target-from-2r",
  "risk-percent-of-account",
  "notional-is-not-risk",
  "fees-round-trip",
  "expected-value",
  "ticket-go",
  "nes-heavier",
  "no-silent-clamp",
  "fill-stop-tp-prices",
  "actual-r-vs-budget-r",
  "overnight-is-no",
  "tick-value",
  "three-losses",
  "win-one-lose-two",
] as const;

test.describe("Size the book", () => {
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

  test("unsigned Continue opens the first sitting", async ({ page }) => {
    await page.goto("/dashboard");
    const cta = page.getByTestId("continue-cta");
    await expect(cta).toHaveAttribute("href", /\/learn\/points-times-value/);
    await expect(cta).toContainText(/size the book/i);
    await expect(cta).toContainText(/points/i);
  });

  test("all track slugs open on the desk", async ({ page }) => {
    for (const slug of SLUGS) {
      await page.goto(`/learn/${slug}`);
      await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(/^the idea$/i)).toBeVisible();
    }
  });

  test("idea states the formula", async ({ page }) => {
    await page.goto("/learn/points-times-value");
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".desk-formula")).toContainText(/dollars = stop_pts/i);
  });

  test("walks one full sitting of points-times-value", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, { path: "/learn/points-times-value", answers: ["$6.50"] });

    await expect(page.getByRole("heading", { name: /that.?s the sitting/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/\d+ of \d+ checks/i)).toHaveCount(0);
    const next = page.getByTestId("next-lesson");
    await expect(next).toBeVisible();
    await expect(next).toContainText(/0\.50 tick/i);
    await next.click();
    await expect(page).toHaveURL(/\/learn\/legal-tick/, { timeout: 15_000 });
  });
});
