import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * learnv3 P0/P1 (flagged). The `learnv3` preference routes Simple Mode through a
 * parallel hook (`.learnv3-active`) and swaps the 7-node StageRail for the
 * re-cut 5-movement Spine (Meet · Watch · Try · Drill · Prove+Lock) — without
 * touching the current Simple Mode (which keeps its 7-node ribbon when the flag
 * is off; covered by the other simple-mode specs).
 */
test.describe("learnv3 (flagged)", () => {
  test("flag activates the 5-movement spine; the 7-node ribbon is not used", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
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
            learnv3: true,
          },
          version: 2,
        }),
      },
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // learnv3 hook present on the workspace root.
    await expect(page.locator(".learnv3-active")).toBeAttached();

    // Boot a session, then assert the 5-movement learnv3 spine.
    const spine = page.getByTestId("learnv3-spine");
    if (!(await spine.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /number sense/i }).first().click();
      await page.getByRole("button", { name: /start.*session/i }).first().click();
    }
    await expect(spine).toBeVisible({ timeout: 10_000 });
    await expect(spine.getByRole("button")).toHaveCount(5);
    // The current mode's 7-node ribbon is NOT used in learnv3.
    await expect(page.getByTestId("simple-step-ribbon")).toHaveCount(0);

    // The movement framing band appears above the stage body and frames the
    // opening movement as STUDY ("Meet the idea") — the study/retrieve split is
    // signalled by data-mode (calm warm study vs sharp cool retrieve).
    const header = page.getByTestId("learnv3-movement-header");
    await expect(header).toBeVisible();
    await expect(header).toHaveAttribute("data-mode", "study");
    await expect(header).toHaveAttribute("data-movement", "Meet");
    await expect(header).toContainText("Meet");
    await expect(header).toContainText("Meet the idea.");
    await expect(header.getByText("Study", { exact: true })).toBeVisible();
  });

  test("flag OFF: the movement header is absent and the 7-node ribbon is used", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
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
            learnv3: false,
          },
          version: 2,
        }),
      },
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // The learnv3 hook must NOT be present when the flag is off.
    await expect(page.locator(".learnv3-active")).toHaveCount(0);

    // Boot a session; the current mode keeps its 7-node ribbon and shows no band.
    const ribbon = page.getByTestId("simple-step-ribbon");
    if (!(await ribbon.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /number sense/i }).first().click();
      await page.getByRole("button", { name: /start.*session/i }).first().click();
    }
    await expect(ribbon).toBeVisible({ timeout: 10_000 });
    await expect(ribbon.getByRole("button")).toHaveCount(7);
    await expect(page.getByTestId("learnv3-movement-header")).toHaveCount(0);
    await expect(page.getByTestId("learnv3-spine")).toHaveCount(0);
  });

  // Buttons that advance Meet → Watch → Try → Drill, in priority order (same
  // body flow as the current mode; learnv3 only re-presents it). Mirrors the
  // sealed-Prove-It autopilot so we can park the session at Prove It and then
  // jump with a number key.
  const ADVANCE = [
    /next guided/i,
    /continue to you-?try/i,
    /continue to reps/i,
    /next rep/i,
    /continue to prove it/i,
    /worked this out on paper/i, // you-try gate
    /worked this on paper/i, // guided gate
    /start practice/i, // reps gate
    /^got it$/i, // you-try / reps self-report
  ];

  async function autopilotToProveIt(page: import("@playwright/test").Page): Promise<void> {
    for (let i = 0; i < 60; i++) {
      if (await page.getByText(/revealed together at the end/i).isVisible().catch(() => false)) return;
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

  test("number keys jump by MOVEMENT (1–5), not the 7 internal steps", async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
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
            learnv3: true,
          },
          version: 2,
        }),
      },
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const spine = page.getByTestId("learnv3-spine");
    if (!(await spine.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /number sense/i }).first().click();
      await page.getByRole("button", { name: /start.*session/i }).first().click();
    }
    await expect(spine).toBeVisible({ timeout: 10_000 });
    await expect(spine.locator(".rail-seg")).toHaveCount(5);

    // The Phase-3 WS5 digit rule (.simple-step-ribbon .rail-seg::before {
    // content: attr(data-shortcut) }) applies to the learnv3 spine too — it
    // reuses .simple-step-ribbon + .rail-seg — so movements surface digits 1–5.
    const segDigits = await spine.locator(".rail-seg").evaluateAll((els) =>
      els.map((el) => ({
        shortcut: el.getAttribute("data-shortcut"),
        before: getComputedStyle(el, "::before").content,
      })),
    );
    expect(segDigits.map((d) => d.shortcut)).toEqual(["1", "2", "3", "4", "5"]);
    for (const d of segDigits) {
      // ::before content resolves to the quoted digit (e.g. '"3"').
      expect(d.before).toContain(d.shortcut ?? "");
    }

    // Walk Meet → Watch → Try → Drill → Prove It (fast-dwell bypassed by seed):
    // reveal the idea, restate, answer the quick check, then autopilot the rest.
    await page.getByRole("button", { name: /reveal the idea/i }).click();
    const summary = page.getByPlaceholder(/type your summary/i);
    await summary.waitFor({ state: "visible", timeout: 8000 });
    await summary.fill("Absolute value is distance from zero.");
    await page.getByRole("button", { name: /move to quick check/i }).click();
    await expect(async () => {
      const show = page.getByRole("button", { name: /show answer options/i });
      if (await show.isVisible().catch(() => false)) await show.click({ timeout: 800 }).catch(() => {});
      await expect(page.getByRole("radiogroup", { name: /how sure are you/i })).toBeVisible({ timeout: 800 });
    }).toPass({ timeout: 12_000 });
    await page.getByRole("radio", { name: /i think so/i }).click();
    await page.getByRole("button", { name: "9", exact: true }).click();
    await page.getByRole("button", { name: /continue to guided/i }).click({ timeout: 8000 });
    await autopilotToProveIt(page);

    // Parked at the Prove · Lock movement (internal step 5).
    const header = page.getByTestId("learnv3-movement-header");
    await expect(header).toHaveAttribute("data-movement", /Prove/, { timeout: 8000 });

    // Press '3'. In the 5-movement model this jumps to the TRY movement —
    // internal step 3 / You-try (MOVEMENT_TO_FIRST_STEP[2] = 3). Under the old
    // step-based mapping, '3' would land on internal step 3-1 = 2 (Watch /
    // Guided), so asserting "Try" proves the keys are movement-aligned.
    await page.locator("body").press("3");
    await expect(header).toHaveAttribute("data-movement", "Try");
    await expect(header).toContainText("Try it yourself.");
    await expect(page.getByText(/you try/i).first()).toBeVisible();
    // The spine's current segment is the Try movement (digit 3), not Guided (2).
    await expect(spine.locator(".rail-seg.current")).toHaveAttribute("data-shortcut", "3");
  });
});
