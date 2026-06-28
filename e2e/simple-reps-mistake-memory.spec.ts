import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * Dynamic mistake-memory Reps (GLM-led): Reps drills ONLY what the learner
 * missed earlier this session. This walks to You-try, reports "Review" (a miss),
 * and asserts Reps then re-drills it (not the empty "nothing to repair" path).
 * The empty path (no misses → "Continue to Prove It") is covered by
 * simple-prove-it-sealed (its autopilot answers everything correctly).
 */
test.describe("Dynamic mistake-memory Reps", () => {
  test("a You-try miss is re-drilled in Reps", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await seedBase(page, { uiMode: "simple", stemFocus: "math" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const ribbon = page.getByTestId("simple-step-ribbon");
    if (!(await ribbon.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /number sense/i }).first().click();
      await page.getByRole("button", { name: /start.*session/i }).first().click();
    }
    await expect(ribbon).toBeVisible({ timeout: 10_000 });

    // Learn → restate.
    await page.getByRole("button", { name: /reveal the idea/i }).click();
    const summary = page.getByPlaceholder(/type your summary/i);
    await summary.waitFor({ state: "visible", timeout: 8000 });
    await summary.fill("Distance from zero.");
    await page.getByRole("button", { name: /move to quick check/i }).click();

    // Quick Check → answer CORRECTLY (isolate the You-try miss).
    await expect(async () => {
      const show = page.getByRole("button", { name: /show answer options/i });
      if (await show.isVisible().catch(() => false)) await show.click({ timeout: 800 }).catch(() => {});
      await expect(page.getByRole("radiogroup", { name: /how sure are you/i })).toBeVisible({ timeout: 800 });
    }).toPass({ timeout: 12_000 });
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByRole("button", { name: "9", exact: true }).click();
    await page.getByRole("button", { name: /continue to guided/i }).click({ timeout: 8000 });

    // Guided → gate each worked example, advance, until You-try is reached.
    for (let i = 0; i < 14; i++) {
      if (await page.getByRole("button", { name: /worked this out on paper/i }).first().isVisible().catch(() => false)) break;
      const gate = page.getByRole("button", { name: /worked this on paper/i }).first();
      if ((await gate.isVisible().catch(() => false)) && (await gate.isEnabled().catch(() => false))) { await gate.click().catch(() => {}); continue; }
      const next = page.getByRole("button", { name: /next guided/i }).first();
      if (await next.isVisible().catch(() => false)) { await next.click().catch(() => {}); continue; }
      const cont = page.getByRole("button", { name: /continue to you-?try/i }).first();
      if (await cont.isVisible().catch(() => false)) { await cont.click().catch(() => {}); continue; }
      await page.waitForTimeout(120);
    }

    // You-try → work on paper → pick a confidence (paper-first, no answer box) →
    // the self-report reveals → REVIEW (a miss).
    await page.getByRole("button", { name: /worked this out on paper/i }).first().click();
    await page.getByRole("radiogroup", { name: /how sure are you/i }).first()
      .getByRole("radio", { name: /i think so/i }).first().click();
    await page.getByRole("button", { name: /^review$/i }).first().click();

    // Continue to Reps.
    await page.getByRole("button", { name: /continue to reps/i }).click({ timeout: 8000 });

    // Misses lead the rep set: start the reps, then the first rep is the
    // You-try problem we just missed (not the empty "no mistakes" path).
    await page.getByRole("button", { name: /start practice/i }).click({ timeout: 6000 });
    await expect(page.getByText(/Compute \| -8/i)).toBeVisible({ timeout: 6000 });
    await expect(page.getByText(/no mistakes to sharpen/i)).toHaveCount(0);
  });
});
