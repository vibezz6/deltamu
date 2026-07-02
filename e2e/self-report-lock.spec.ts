import { test, expect, type Page } from "@playwright/test";

/**
 * self-report-lock — the WI-1 (Phase 1) contract.
 *
 * The deep-work player asks the learner to self-report ("Matched/Missed" at
 * Guided, "Got it/Missed it" at Reps) after working a problem on paper. WI-1 says:
 * the FIRST verdict LOCKS — clicking a verdict records exactly ONE attempt and
 * queues at most ONE missedItems entry, and the verdict is not changeable.
 *
 * The UI enforces this by REMOVING the verdict buttons after the first click and
 * replacing them with a [data-self-report-locked] "You marked: X" label. This
 * spec proves the lock end-to-end: it walks the player to Guided, self-reports
 * once, and asserts (a) the locked label is shown exactly once, and (b) the
 * verdict buttons are gone from the DOM (so re-clicking is impossible).
 *
 * The e2e fast-dwell flag (localStorage "learnv2_e2e_fastdwell") collapses the
 * paper-first think timers, exactly like simple-step-ribbon.spec.ts.
 */

const LESSON = "/learn/integers-absolute-value";

/** Walk Step 1 (Learn + Quick Check) and land on the Guided step. */
async function walkToGuided(page: Page): Promise<void> {
  await page.goto(LESSON);
  await expect(page.getByTestId("simple-step-ribbon")).toBeVisible({ timeout: 15_000 });

  // ── Step 1: reveal the idea, restate it, answer the quick check ──
  // The player is server-rendered, so its buttons exist in the DOM before React
  // hydration wires up their handlers — a click fired too early is a silent
  // no-op. Retry the FIRST interaction until it actually takes effect (the
  // summary box appears), which also confirms the client island is interactive.
  // Every later click runs post-hydration, so it needs no such guard.
  const reveal = page.getByRole("button", { name: /reveal the idea/i });
  const nextBeat = page.getByRole("button", { name: "Next →", exact: true });
  const summary = page.getByPlaceholder(/type your summary/i);
  await expect(async () => {
    if (!(await summary.isVisible().catch(() => false))) {
      if (await reveal.isVisible().catch(() => false)) await reveal.click({ timeout: 2_000 });
      else if (await nextBeat.isVisible().catch(() => false)) await nextBeat.click({ timeout: 2_000 });
    }
    await expect(summary).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });

  await summary.fill("Absolute value is the distance from zero.");
  await page.getByRole("button", { name: /move to quick check/i }).click();

  // Arm the self-paced quick check, pick a confidence, then answer (correctly).
  await page.getByRole("button", { name: /show answer options/i }).click();
  await page.getByRole("radio", { name: /i think so/i }).click();
  await page.getByRole("button", { name: "9", exact: true }).click(); // |-9| = 9 (correct)

  // Once the quick check resolves, the "Continue to Guided" CTA unlocks.
  // Harden wait (CI timing) before click — similar to other step advances.
  const continueGuided = page.getByRole("button", { name: /continue to guided/i });
  await continueGuided.waitFor({ state: 'visible', timeout: 10000 });
  await expect(continueGuided).toBeEnabled({ timeout: 2000 });
  await continueGuided.click();
  await expect(page.getByRole("button", { name: /worked this on paper/i })).toBeVisible();
}

test.describe("deep-work player — WI-1 self-report lock", () => {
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

  test("Guided: the first verdict locks and the buttons are removed", async ({ page }) => {
    await walkToGuided(page);

    // Engage the first guided problem (paper-first gate), then reveal solution.
    await page.getByRole("button", { name: /worked this on paper/i }).click();
    await page.getByRole("button", { name: /reveal solution/i }).waitFor({ state: 'visible' });
    await page.getByRole("button", { name: /reveal solution/i }).click();

    // Both verdict buttons are present before any self-report.
    const matched = page.getByRole("button", { name: "Matched", exact: true });
    const missed = page.getByRole("button", { name: "Missed", exact: true });
    await expect(matched).toBeVisible();
    await expect(missed).toBeVisible();

    // Record ONE verdict ("Missed").
    await missed.click();

    // (a) The locked label is shown exactly once and reads "You marked: Missed".
    const locked = page.locator("[data-self-report-locked]");
    await expect(locked).toHaveCount(1);
    await expect(locked).toBeVisible();
    await expect(locked).toContainText(/you marked:/i);
    await expect(locked).toContainText(/missed/i);
    await expect(locked).not.toContainText(/matched/i);

    // (b) Re-clicking is impossible: BOTH verdict buttons are gone from the DOM.
    await expect(matched).toHaveCount(0);
    await expect(missed).toHaveCount(0);

    // The lock is stable — the label stays singular and unchanged.
    await expect(locked).toHaveCount(1);
    await expect(locked).toContainText(/missed/i);
  });

  test("Reps: the first verdict locks and the buttons are removed", async ({ page }) => {
    await walkToGuided(page);

    // ── Step 2 Guided: attempt all three worked examples, then advance. ──
    let worked = page.getByRole("button", { name: /worked this on paper/i });
    await worked.waitFor({ state: 'visible' });
    await expect(worked).toBeEnabled({ timeout: 2000 });
    await worked.click();
    await page.getByRole("button", { name: /next guided/i }).waitFor({ state: 'visible' });
    await page.getByRole("button", { name: /next guided/i }).click();

    worked = page.getByRole("button", { name: /worked this on paper/i });
    await worked.waitFor({ state: 'visible' });
    await expect(worked).toBeEnabled({ timeout: 2000 });
    await worked.click();
    await page.getByRole("button", { name: /next guided/i }).waitFor({ state: 'visible' });
    await page.getByRole("button", { name: /next guided/i }).click();

    worked = page.getByRole("button", { name: /worked this on paper/i });
    await worked.waitFor({ state: 'visible' });
    await expect(worked).toBeEnabled({ timeout: 2000 });
    await worked.click();
    await page.getByRole("button", { name: /continue to you/i }).waitFor({ state: 'visible' });
    await page.getByRole("button", { name: /continue to you/i }).click();

    // ── Step 3 You-try: self-report one item so anyTryDone unlocks Reps. ──
    await page.getByRole("button", { name: /worked this out on paper/i }).first().click();
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByRole("button", { name: "Got it", exact: true }).click(); // correct → no extra miss queued
    await page.getByRole("button", { name: /continue to reps/i }).click();

    // ── Step 4 Reps: start practice, then record ONE verdict ("Review"). ──
    await page.getByRole("button", { name: /start practice/i }).click();

    const gotIt = page.getByRole("button", { name: "Got it", exact: true });
    const missed = page.getByRole("button", { name: "Missed it", exact: true });
    await expect(gotIt).toBeVisible();
    await expect(missed).toBeVisible();

    await missed.click();

    // (a) The locked label is shown exactly once and reads "You marked: Missed it".
    const locked = page.locator("[data-self-report-locked]");
    await expect(locked).toHaveCount(1);
    await expect(locked).toBeVisible();
    await expect(locked).toContainText(/you marked:/i);
    await expect(locked).toContainText(/missed it/i);

    // (b) Re-clicking is impossible: BOTH verdict buttons are gone from the DOM.
    await expect(gotIt).toHaveCount(0);
    await expect(missed).toHaveCount(0);
  });
});
