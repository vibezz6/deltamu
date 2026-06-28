import { test, expect, type Page } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * Full Math block walk that proves V3 Decision 7 (sealed Prove It): answers lock
 * during the run with NO per-question result, and metrics surface only in the
 * Debrief. Uses the e2e fast-dwell flag (set by seedBase) to collapse the
 * paper-first think timers. Content = stem-math-m1a (3 guided · 2 you-try ·
 * 4 reps · 2 quiz).
 */

// Buttons that advance Guided → You-try → Reps, in priority order. Forward
// "advance" buttons come first so we never loop on a self-report that stays
// on screen; gates/think-ready/report follow (only one is live at a time, and
// disabled CTAs are skipped via the isEnabled() check).
const ADVANCE = [
  /next guided/i,
  /continue to you-?try/i,
  /continue to reps/i,
  /next rep/i,
  /continue to prove it/i,
  /worked this out on paper/i, // you-try gate (note "out" — distinct from guided)
  /worked this on paper/i, // guided gate
  /start practice/i, // reps gate
  /^got it$/i, // you-try / reps self-report (required to satisfy their gates)
];

async function autopilotToProveIt(page: Page): Promise<void> {
  for (let i = 0; i < 60; i++) {
    // The sealed Prove It intro appears the moment we arrive — stop there.
    if (await page.getByText(/revealed together at the end/i).isVisible().catch(() => false)) return;
    // You-try confidence beat: after the paper-gate, a "how sure are you" radiogroup
    // appears (paper-first — no answer box). Picking a confidence reveals the
    // [Got it] self-report (handled below via /^got it$/i). QC's identical
    // radiogroup is answered explicitly before this autopilot runs.
    const sure = page.getByRole("radiogroup", { name: /how sure are you/i }).first();
    if (await sure.isVisible().catch(() => false)) {
      await sure.getByRole("radio", { name: /i think so/i }).first().click().catch(() => {});
      continue;
    }
    let clicked = false;
    for (const re of ADVANCE) {
      const btn = page.getByRole("button", { name: re }).first();
      if (
        (await btn.isVisible().catch(() => false)) &&
        (await btn.isEnabled().catch(() => false))
      ) {
        await btn.click().catch(() => {});
        clicked = true;
        break;
      }
    }
    if (!clicked) await page.waitForTimeout(120);
  }
}

test.describe("Simple Mode — sealed Prove It (Decision 7)", () => {
  test("answers lock with no result during the run; metrics appear only in the debrief", async ({ page }) => {
    const INTENTION = "Master absolute value sign rules";
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await seedBase(page, { uiMode: "simple", stemFocus: "math" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Launchpad → Math → Start.
    const ribbon = page.getByTestId("simple-step-ribbon");
    if (!(await ribbon.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /number sense/i }).first().click();
      await page.getByPlaceholder(/understand why/i).fill(INTENTION).catch(() => {});
      await page.getByRole("button", { name: /start.*session/i }).first().click();
    }
    await expect(ribbon).toBeVisible({ timeout: 10_000 });

    // Intention is LIVE — the quiet anchor shows during the session (not dead theater).
    await expect(page.getByText(`Today: ${INTENTION}`)).toBeVisible();

    // Learn → restate the idea.
    // Encounter: a prediction beat precedes the concept reveal (prior-knowledge activation).
    await expect(page.getByText(/what comes to mind when you think about/i)).toBeVisible();
    await page.getByRole("button", { name: /reveal the idea/i }).click();
    const summary = page.getByPlaceholder(/type your summary/i);
    await summary.waitFor({ state: "visible", timeout: 8000 });
    await summary.fill("Absolute value is distance from zero; sign rules matter.");
    await page.getByRole("button", { name: /move to quick check/i }).click();

    // Quick Check → reveal options (think-beat bypassed) → confidence → answer.
    await expect(async () => {
      const show = page.getByRole("button", { name: /show answer options/i });
      if (await show.isVisible().catch(() => false)) await show.click({ timeout: 800 }).catch(() => {});
      await expect(page.getByRole("radiogroup", { name: /how sure are you/i })).toBeVisible({ timeout: 800 });
    }).toPass({ timeout: 12_000 });
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByRole("button", { name: "9", exact: true }).click();
    await page.getByRole("button", { name: /continue to guided/i }).click({ timeout: 8000 });

    // Auto-pilot through Guided (3) → You-try (2) → Reps (4) to Prove It.
    await autopilotToProveIt(page);

    // ── Sealed run is active ──
    await expect(page.getByText(/revealed together at the end/i)).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/immediate feedback/i)).toHaveCount(0);

    // Lock question 1: pick an option (→ "Lock answer" appears) + confidence, then lock.
    await page.locator('input[name="cpq0"]').first().check();
    await page.getByRole("radio", { name: /i think so/i }).first().click();
    await page.getByRole("button", { name: /lock answer/i }).first().click();
    await expect(page.locator("[data-sealed-answered]").first()).toBeVisible({ timeout: 4000 });
    // No success/danger result text leaked into the sealed run.
    await expect(page.getByText(/absolute value is distance from zero: 9/i)).toHaveCount(0);

    // Lock question 2.
    await page.locator('input[name="cpq1"]').first().check();
    await page.getByRole("radio", { name: /i think so/i }).first().click();
    await page.getByRole("button", { name: /lock answer/i }).first().click();

    // Neutral "All N answered" — and NO score percentage during the run.
    await expect(page.getByText(/all 2 answered/i)).toBeVisible({ timeout: 6000 });

    // Continue → Lock in → reflect → finish.
    await page.getByRole("button", { name: /continue to lock it in/i }).click();
    // REGRESSION GUARD (step-7 trap): pressing Space at the final step must NOT
    // advance to a phantom step that unmounts the reflection. The jot must persist.
    await page.locator("body").press("Space");
    await expect(page.locator("textarea.simple-jot-area").first()).toBeVisible();
    await page.locator("textarea.simple-jot-area").first().fill(
      "Sign flips when subtracting a negative; absolute value is distance from zero.",
    );
    await page.getByRole("button", { name: /complete & review|finish session/i }).first().click();

    // ── Debrief: metrics live HERE (and only here). ──
    await expect(page.getByText(/session complete/i)).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/prove it/i).first()).toBeVisible();
    // Per-item calibrated misconceptions surface here (the run was sealed).
    await expect(page.getByText(/review your misses/i)).toBeVisible();
    // ...and the intention is called back in the Debrief (the goal-directed loop closes).
    await expect(page.getByText(`You set out to: ${INTENTION}`)).toBeVisible();
    // customMinutes surfaces as a quiet planned-length in the Debrief (no live timer during the run).
    await expect(page.getByText(/planned \d+m/i)).toBeVisible();
  });
});
