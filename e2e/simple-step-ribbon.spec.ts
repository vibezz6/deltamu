import { test, expect } from "@playwright/test";

/**
 * simple-step-ribbon — the crown-jewel contract.
 *
 * Boots a BUNDLED sample lesson (reachable with no backend) and asserts:
 *   1. the 6-node ribbon (data-testid="simple-step-ribbon") is present, and
 *   2. the first stage shows the idea (the prediction beat → reveal → restate).
 *
 * The e2e fast-dwell flag (localStorage "learnv2_e2e_fastdwell") collapses the
 * paper-first think timers so the walk is fast and deterministic.
 */

const LESSON = "/learn/integers-absolute-value";

test.describe("deep-work player — simple-step-ribbon", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("learnv2_e2e_fastdwell", "1");
      } catch {
        /* storage may be unavailable; the test still works without fast-dwell */
      }
    });
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("boots a bundled lesson with the 6-node ribbon", async ({ page }) => {
    await page.goto(LESSON);

    const ribbon = page.getByTestId("simple-step-ribbon");
    await expect(ribbon).toBeVisible({ timeout: 10_000 });
    await expect(ribbon.getByRole("button")).toHaveCount(6);

    // The rail header reads "Step N of 6".
    await expect(page.getByText(/step \d+ of 6/i)).toBeVisible();
  });

  test("the first stage shows the idea (reveal → restate)", async ({ page }) => {
    await page.goto(LESSON);

    await expect(page.getByTestId("simple-step-ribbon")).toBeVisible({ timeout: 10_000 });

    // A prediction beat precedes the concept reveal (prior-knowledge activation).
    await expect(
      page.getByText(/what comes to mind when you think about/i),
    ).toBeVisible();

    // Re-click until the client island is interactive: in dev a click before
    // React hydrates is a silent no-op (the SSR'd button exists pre-hydration).
    await expect(async () => {
      await page.getByRole("button", { name: /reveal the idea/i }).click();
      await expect(page.getByText(/^the idea$/i).first()).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });

    // Walk the teach beats until the "restate in your own words" prompt appears.
    const summary = page.getByPlaceholder(/type your summary/i);
    const nextBeat = page.getByRole("button", { name: "Next →", exact: true });
    await expect(async () => {
      if (!(await summary.isVisible().catch(() => false)) && (await nextBeat.isVisible().catch(() => false))) {
        await nextBeat.click({ timeout: 2_000 });
      }
      await expect(summary).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
  });

  test("keeps the six rail stages tappable and named on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);

    const ribbon = page.getByTestId("simple-step-ribbon");
    await expect(ribbon).toBeVisible({ timeout: 10_000 });
    await expect(ribbon.getByRole("button")).toHaveCount(6);

    const heights = await ribbon.getByRole("button").evaluateAll((buttons) =>
      buttons.map((button) => Math.round(button.getBoundingClientRect().height)),
    );
    expect(heights.every((height) => height >= 44)).toBeTruthy();

    await expect(ribbon.getByRole("button", { name: /step 1 of 6: learn.*current/i })).toBeVisible();
    await expect(ribbon.getByRole("button", { name: /step 2 of 6: guided.*locked/i })).toBeVisible();
  });

  test("a calm count-up stopwatch is shown during the lesson", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("simple-step-ribbon")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("lesson-stopwatch")).toBeVisible();
  });
});
