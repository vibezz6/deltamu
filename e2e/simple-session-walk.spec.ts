import { test, expect } from "@playwright/test";
import { DESKTOP_VIEWPORT, seedBase } from "./helpers/seed";

/**
 * Interactive session walk (with E2E fast-dwell bypass).
 * Boots a Simple Mode Math session and verifies the cockpit wires together:
 * track picker → session intent → lesson shell with the 7-stage rail.
 * This is the integration net that protects the session-flow redesign.
 */
test.describe("Simple Mode — session boot", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
  });

  async function startMathSession(page: import("@playwright/test").Page) {
    await seedBase(page, { uiMode: "simple", stemFocus: "math" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // If a session is already resumed, the rail is visible — done.
    const ribbon = page.getByTestId("simple-step-ribbon");
    if (await ribbon.isVisible().catch(() => false)) return ribbon;

    // Launchpad → pick Math track → opens Session Intent.
    const mathCard = page.getByRole("button", { name: /number sense/i }).first();
    if (await mathCard.isVisible().catch(() => false)) {
      await mathCard.click();
    }
    // Session Intent → Start.
    const start = page.getByRole("button", { name: /start.*session/i });
    await start.first().waitFor({ state: "visible", timeout: 8000 });
    await start.first().click();
    return ribbon;
  }

  test("boots a session with the 7-stage rail", async ({ page }) => {
    const ribbon = await startMathSession(page);
    await expect(ribbon).toBeVisible({ timeout: 10_000 });
    await expect(ribbon.getByRole("button")).toHaveCount(7);
  });

  test("the idea (Learn) stage is the first thing shown", async ({ page }) => {
    await startMathSession(page);
    // The first stage shows the core idea heading "The idea".
    await expect(page.getByText(/the idea/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("walks Learn → Quick Check (dwell bypassed, radiogroup reachable)", async ({ page }) => {
    await startMathSession(page);
    await expect(page.getByText(/the idea/i).first()).toBeVisible({ timeout: 10_000 });

    // Restate the idea in your own words, then advance to the Quick Check.
    await page.getByRole("button", { name: /reveal the idea/i }).click();
    const summary = page.getByPlaceholder(/type your summary/i);
    await summary.waitFor({ state: "visible", timeout: 8000 });
    await summary.fill("It means the sign flips when you multiply two negatives.");
    await page.getByRole("button", { name: /move to quick check/i }).click();

    // Quick Check stage appears.
    await expect(page.getByText(/quick check/i).first()).toBeVisible({ timeout: 8000 });

    // Reveal the options. The think-first countdown is collapsed by the e2e fast-dwell
    // flag, so the trigger button re-renders almost immediately — retry the click until
    // the confidence picker (a11y radiogroup) is reachable.
    await expect(async () => {
      const showOpts = page.getByRole("button", { name: /show answer options/i });
      if (await showOpts.isVisible().catch(() => false)) {
        await showOpts.click({ timeout: 1000 }).catch(() => {});
      }
      await expect(
        page.getByRole("radiogroup", { name: /how sure are you/i }),
      ).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 12_000 });
  });
});
