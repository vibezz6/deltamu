import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * Simple-Mode-only loop guard.
 *
 * Phase 1 reduced the running app to Simple Mode only: the sole entry points are
 * the launchpad (Today, "/") and Settings, and the uiMode flag is retired. The
 * old full-mode lesson deep-link (/subjects/:id/:node → LessonPage) was cut, so
 * any stale deep-link must fall through the catch-all redirect back onto the
 * Simple launchpad — and none of the full-mode lesson CTAs may leak through.
 *
 * (The live Simple session flow itself — the 7-stage ribbon, gated steps,
 * sealed Prove It — is covered by simple-session-walk / simple-stem-block /
 * simple-prove-it-sealed. This spec only guards that full-mode access is gone.)
 *
 * Predecessor note: this file previously asserted the simple-vs-full CTA
 * differences ON the LessonPage. That surface (and full mode itself) no longer
 * exists in a Simple-Mode-only app, so the assertion was re-pointed to the
 * redirect contract rather than weakened or removed.
 */
test.describe("Simple-Mode-only loop", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
  });

  test("a retired full-mode lesson deep-link redirects to the Simple launchpad", async ({ page }) => {
    await seedBase(page, { uiMode: "simple", stemFocus: "math" });
    await page.goto("/subjects/math/m1");
    await page.waitForLoadState("networkidle");

    // Catch-all redirect: the deleted full-mode lesson route lands on Today.
    await expect(
      page.locator("h1").filter({ hasText: "What do you want to build today?" }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/$/);

    // The full-mode lesson surface is gone — none of its CTAs leak through.
    await expect(page.getByRole("link", { name: "Take quiz" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Office hours" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark complete" })).toHaveCount(0);
  });
});
