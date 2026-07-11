import { test, expect, type Page } from "@playwright/test";

/**
 * full-session — crown contract: walk all 6 stages on a bundled lesson with
 * fastdwell, finish at Lock-in, land on the debrief. Catches finish-gate and
 * step-advance regressions without requiring Supabase.
 */

const LESSON = "/learn/integers-absolute-value";

async function armFastdwell(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("simplework_e2e_fastdwell", "1");
    } catch {
      /* ignore */
    }
  });
}

/** Hydration-safe click until a post-condition appears. */
async function clickUntil(
  page: Page,
  click: () => Promise<void>,
  until: () => Promise<void>,
  timeout = 15_000,
) {
  await expect(async () => {
    await click();
    await until();
  }).toPass({ timeout });
}

async function walkLearnAndQc(page: Page) {
  await page.goto(LESSON);
  await expect(page.getByTestId("simple-step-ribbon")).toBeVisible({ timeout: 15_000 });

  const reveal = page.getByRole("button", { name: /reveal the idea/i });
  const nextBeat = page.getByRole("button", { name: "Next →", exact: true });
  const toQc = page.getByRole("button", { name: /move to quick check/i });

  await expect(async () => {
    if (!(await toQc.isVisible().catch(() => false))) {
      if (await reveal.isVisible().catch(() => false)) await reveal.click({ timeout: 2_000 });
      else if (await nextBeat.isVisible().catch(() => false)) await nextBeat.click({ timeout: 2_000 });
    }
    await expect(toQc).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });

  await toQc.click();
  await page.getByRole("button", { name: /show answer options/i }).click();
  await page.getByRole("radio", { name: /i think so/i }).click();
  await page.getByRole("button", { name: "9", exact: true }).click();

  const continueGuided = page.getByRole("button", { name: /continue to guided/i });
  await continueGuided.waitFor({ state: "visible", timeout: 10_000 });
  await expect(continueGuided).toBeEnabled();
  await continueGuided.click();
  await expect(page.getByRole("button", { name: /worked this on paper/i })).toBeVisible();
}

/** Paper-gate each guided example; Matched so we don't queue extra misses. */
async function walkGuided(page: Page) {
  for (let i = 0; i < 3; i++) {
    const paper = page.getByRole("button", { name: /worked this on paper/i });
    await paper.waitFor({ state: "visible", timeout: 10_000 });
    await expect(paper).toBeEnabled({ timeout: 5_000 });
    await paper.click();

    await page.getByRole("button", { name: /reveal solution/i }).click();
    // Explanation optional for advance; Matched needs solution revealed first.
    const matched = page.getByRole("button", { name: "Matched", exact: true });
    await expect(matched).toBeVisible({ timeout: 5_000 });
    await matched.click();

    if (i < 2) {
      await page.getByRole("button", { name: /next guided/i }).click();
    } else {
      await page.getByRole("button", { name: /continue to you/i }).click();
    }
  }
}

async function walkYouTry(page: Page) {
  // integers has 2 try-it items — clear both with Got it.
  for (let i = 0; i < 2; i++) {
    const paper = page.getByRole("button", { name: /worked this out on paper/i });
    await paper.waitFor({ state: "visible", timeout: 10_000 });
    await expect(paper).toBeEnabled({ timeout: 5_000 });
    await paper.click();
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByRole("button", { name: "Got it", exact: true }).click();
    if (i === 0) {
      const next = page.getByRole("button", { name: /next you-try/i });
      await next.waitFor({ state: "visible", timeout: 5_000 });
      await next.click();
    }
  }
  await page.getByRole("button", { name: /continue to reps/i }).click();
}

async function walkReps(page: Page) {
  // No misses → 2 practice reps (practice.slice(0, 2)).
  const start = page.getByRole("button", { name: /start practice/i });
  await start.waitFor({ state: "visible", timeout: 10_000 });
  await expect(start).toBeEnabled({ timeout: 5_000 });
  await start.click();

  for (let i = 0; i < 2; i++) {
    const gotIt = page.getByRole("button", { name: "Got it", exact: true });
    await expect(gotIt).toBeVisible({ timeout: 5_000 });
    await gotIt.click();
    if (i === 0) {
      await page.getByRole("button", { name: /next rep/i }).click();
    } else {
      await page.getByRole("button", { name: /continue to prove/i }).click();
    }
  }
}

async function walkProveIt(page: Page) {
  // Q1 (index 0): |-9| = 9 · Q2: -4+6-(-2) = 4
  const answers = ["9", "4"] as const;
  for (let qi = 0; qi < answers.length; qi++) {
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByText(answers[qi], { exact: true }).click();
    await page.getByRole("button", { name: /lock answer/i }).click();
    if (qi < answers.length - 1) {
      await page.getByRole("button", { name: /next question/i }).click();
    }
  }
  await page.getByRole("button", { name: /continue to lock it in/i }).click();
}

async function walkLockInAndFinish(page: Page) {
  const jot = page.locator("textarea.simple-jot-area");
  await expect(jot).toBeVisible({ timeout: 10_000 });
  await jot.fill("Absolute value is distance from zero. Signs matter on ops.");

  const finish = page.getByRole("button", { name: /complete & review/i });
  await expect(finish).toBeEnabled({ timeout: 5_000 });
  await finish.click();

  // Debrief / SessionSummary surface
  await expect(page.getByText(/session|debrief|strong|accuracy|what stuck/i).first()).toBeVisible({
    timeout: 10_000,
  });
  // Continue from summary should leave the lesson (no Supabase → still navigates).
  const cont = page.getByRole("button", { name: /continue|back to lessons|done/i }).first();
  if (await cont.isVisible().catch(() => false)) {
    await cont.click();
    await expect(page).toHaveURL(/\/learn/, { timeout: 15_000 });
  }
}

test.describe("deep-work player — full session", () => {
  test.beforeEach(async ({ page }) => {
    await armFastdwell(page);
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("walks Learn → Lock-in on integers and can finish", async ({ page }) => {
    test.setTimeout(120_000);

    await walkLearnAndQc(page);
    await expect(page.getByText(/step 2 of 6/i)).toBeVisible();

    await walkGuided(page);
    await expect(page.getByText(/step 3 of 6|you try/i).first()).toBeVisible();

    await walkYouTry(page);
    await expect(page.getByText(/step 4 of 6|reps/i).first()).toBeVisible();

    await walkReps(page);
    await expect(page.getByText(/step 5 of 6|prove it/i).first()).toBeVisible();

    await walkProveIt(page);
    await expect(page.getByText(/step 6 of 6|lock/i).first()).toBeVisible();

    await walkLockInAndFinish(page);
  });

  test("pause dialog is honest about save-on-finish", async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId("simple-step-ribbon")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: /^pause$/i }).click();
    const dialog = page.getByRole("dialog", { name: /pause session/i });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/progress saves when you/i);
    await expect(dialog).toContainText(/finish/i);
    await expect(dialog.getByRole("button", { name: /leave without saving/i })).toBeVisible();
    await dialog.getByRole("button", { name: /keep going/i }).click();
    await expect(dialog).toHaveCount(0);
  });
});
