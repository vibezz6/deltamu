import { expect, test } from "@playwright/test";
import { openClassicDesk } from "./classicDesk";
import { enableLegacy } from "./legacy";

test("continue home is one click to a lesson", async ({ page }) => {
  await page.goto("/today");

  await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
  await openClassicDesk(page);
  const cta = page.getByTestId("continue-cta");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", /\/learn\/prep-whole-numbers/);
  await expect(cta).toContainText(/sitting 01/i);

  await expect(page.getByRole("heading", { name: "Welcome back" })).toHaveCount(0);
  await expect(page.getByText(/no scores, no streaks/i)).toHaveCount(0);
});

test("guest path has no plan, notes, or calibration", async ({ page, context }) => {
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /^plan$/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^notes$/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /calibration/i })).toHaveCount(0);

  await page.goto("/settings");
  await expect(page.getByRole("link", { name: /check your feel/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /calibration/i })).toHaveCount(0);

  await enableLegacy(context);
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: /math from zero/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /size the book/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /english from zero/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pick a track" })).toHaveCount(0);
});

test("unsigned continue follows this-device progress", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "simplework_progress",
      value: "1|integers-absolute-value|integers-absolute-value",
      url: "http://127.0.0.1:8080",
    },
  ]);
  await page.goto("/today");
  await openClassicDesk(page);
  await expect(page.getByTestId("continue-cta")).toHaveAttribute(
    "href",
    /\/learn\/number-line-negatives/,
  );
});
