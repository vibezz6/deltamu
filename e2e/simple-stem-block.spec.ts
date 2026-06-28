import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * STEM Deep Work Block — entry, pause, and block-level resume.
 *
 * Rewritten for the live session-flow (the old "Begin Deep Work Block" button +
 * phone/water/notebook readiness checklist were removed in the redesign). The
 * current entry is: Launchpad → pick the Math track → "Start session →".
 * Selectors mirror the passing e2e/simple-session-walk.spec.ts.
 */

const FIRST_MATH_LESSON_ID = "stem-math-m1a"; // first lesson in getLessonsForFocus("math")

/** Launchpad → Math track → Start session. Returns the stage-ribbon locator. */
async function startMathSession(page: import("@playwright/test").Page) {
  await seedBase(page, { uiMode: "simple", stemFocus: "math" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const ribbon = page.getByTestId("simple-step-ribbon");
  // Already resumed into a session.
  if (await ribbon.isVisible().catch(() => false)) return ribbon;

  // Launchpad → pick Math track (card labelled with its "Number sense" blurb).
  const mathCard = page.getByRole("button", { name: /number sense/i }).first();
  if (await mathCard.isVisible().catch(() => false)) {
    await mathCard.click();
  }
  // Session intent → Start.
  const start = page.getByRole("button", { name: /start.*session/i });
  await start.first().waitFor({ state: "visible", timeout: 8000 });
  await start.first().click();
  return ribbon;
}

test.describe("STEM Deep Work Block", () => {
  test("can start a deep work block and see the 7-node stage ribbon", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const ribbon = await startMathSession(page);
    await expect(ribbon).toBeVisible({ timeout: 10_000 });
    // The stage ribbon contract: exactly 7 stage nodes/buttons.
    await expect(ribbon.getByRole("button")).toHaveCount(7);
  });

  test("Escape opens the pause dialog when in a lesson", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const ribbon = await startMathSession(page);
    await expect(ribbon).toBeVisible({ timeout: 10_000 });

    // Make sure focus is not inside an input (the keyboard hook ignores typing).
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Escape");

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 3000 });
    await expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  test("a persisted block resumes on load and survives reload (block-level)", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    // Seed a persisted block directly. seedBase re-runs on every navigation
    // (incl. reload), so seeding currentPureLessonId here is what makes the
    // block-level resume contract observable across a reload.
    await seedBase(page, {
      uiMode: "simple",
      stemFocus: "math",
      storageKeys: {
        learnv2_preferences: JSON.stringify({
          state: {
            onboardingCompleted: true,
            theme: "dark",
            uiMode: "simple",
            stemFocus: "math",
            currentPureLessonId: FIRST_MATH_LESSON_ID,
            completedLessonIds: [],
          },
          version: 0,
        }),
      },
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const ribbon = page.getByTestId("simple-step-ribbon");
    // Resume effect (stemFocus + currentPureLessonId) mounts the session on load.
    await expect(ribbon).toBeVisible({ timeout: 10_000 });

    // Reload → still resumes the same block.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(ribbon).toBeVisible({ timeout: 5000 });
  });
});
