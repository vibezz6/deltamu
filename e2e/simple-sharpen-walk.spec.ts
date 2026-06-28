import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * First e2e coverage for Sharpen (the cross-session spaced-review screen).
 * Locks both the de-boxed Lamplight reskin (simple-step-card, no old Card chrome,
 * two-beat reveal, text-link self-report) AND the SRS contract (a seeded DUE
 * mistake is queued and walkable to completion). A mistake with no lastReviewedAt
 * is due immediately, so buildSharpenSession includes it.
 */
test.describe("Simple Mode — Sharpen (cross-session review)", () => {
  test("walks a seeded due mistake through the de-boxed reveal to completion", async ({ page }) => {
    const mistake = {
      id: "m-e2e-sharpen-1",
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

    // Launchpad surfaces the recessive Sharpen line ("1 weak spot · sharpen") → enter.
    await page.getByRole("button", { name: /weak spot.*sharpen/i }).click();

    // De-boxed container (simple-step-card), NOT the old Card chrome.
    await expect(page.locator(".simple-step-card")).toBeVisible();
    await expect(page.getByText(/simplify/i)).toBeVisible();

    // Paper-first gate → two-beat reveal → text-link self-report.
    await page.getByRole("button", { name: /i've worked it out/i }).click();
    await page.getByRole("button", { name: /reveal solution/i }).click();
    await expect(page.getByText(/equals 7/i)).toBeVisible();
    await page.getByRole("button", { name: /reveal explanation/i }).click();
    await expect(page.getByText(/never negative/i)).toBeVisible();
    await page.getByRole("button", { name: /got it right/i }).click();

    // Done state (de-boxed prose).
    await expect(page.getByText(/sharpen complete/i)).toBeVisible();
  });
});
