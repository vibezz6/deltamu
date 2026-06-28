import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * Locks the ACTIONABLE session-start warm-up (Task 8).
 * The commitment screen ("Set your intention") surfaces queued Sharpen items as a
 * real control, not passive text: the learner can work a due mistake inline BEFORE
 * starting the session, then return to the commitment form. A mistake with no
 * lastReviewedAt is due immediately, so buildSharpenSession queues it.
 */
test.describe("Simple Mode — actionable session-start warm-up", () => {
  test("works a queued Sharpen item inline before the session, then returns to commit", async ({ page }) => {
    const mistake = {
      id: "m-e2e-warmup-1",
      lessonId: "stem-math-m1a",
      lessonTitle: "Integers & Absolute Value",
      focus: "math",
      step: "Practice",
      problem: "Simplify |-7|",
      solution: "Equals 7",
      explanation: "Absolute value is never negative.",
      type: "calculation",
      createdAt: Date.now() - 1000,
      timesReviewed: 0,
      streak: 0,
      mastered: false,
      // no lastReviewedAt → due immediately
    };

    await page.setViewportSize(DESKTOP_VIEWPORT);
    await seedBase(page, {
      uiMode: "simple",
      stemFocus: "math",
      storageKeys: { learnv2_stem_mistakes_v1: JSON.stringify([mistake]) },
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Launchpad → pick the Math track → opens the commitment ("Set your intention") screen.
    const mathCard = page.getByRole("button", { name: /number sense/i }).first();
    await mathCard.waitFor({ state: "visible", timeout: 8000 });
    await mathCard.click();

    // The warm-up is an actionable control on the commitment screen.
    const warmUp = page.getByRole("button", { name: /warm up first/i });
    await expect(warmUp).toBeVisible({ timeout: 8000 });
    await warmUp.click();

    // Sharpen renders in place of the form (de-boxed simple-step-card + the seeded problem).
    await expect(page.locator(".simple-step-card").first()).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/simplify/i)).toBeVisible();

    // Paper-first gate → reveal the solution.
    await page.getByRole("button", { name: /i've worked it out/i }).click({ timeout: 5000 });
    await page.getByRole("button", { name: /reveal solution/i }).click({ timeout: 5000 });
    await expect(page.getByText(/equals 7/i)).toBeVisible({ timeout: 5000 });

    // Exit Sharpen (its End control) → back on the commitment screen.
    await page.getByRole("button", { name: /^end$/i }).click({ timeout: 5000 });
    await expect(page.getByRole("heading", { name: /set your intention/i })).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole("button", { name: /start.*session/i })).toBeVisible({ timeout: 8000 });
  });
});
