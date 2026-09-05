import { expect, test } from "@playwright/test";
import { walkDesk } from "./deskWalk";
import { enableLegacy } from "./legacy";

const TRACK_A_SLUGS = [
  "prep-whole-numbers",
  "prep-fractions-parts-line",
  "prep-equivalent-fractions",
  "prep-decimals-fractions",
  "prep-percents-hundred",
  "prep-ratio-rate",
  "prep-proportions",
  "prep-letters-numbers",
  "prep-write-five-sentences",
  "prep-sit-sixty-minutes",
] as const;

test.describe("Prep", () => {
  test("Today CTA starts Sitting 01", async ({ page }) => {
    await page.goto("/dashboard");
    const cta = page.getByTestId("continue-cta");
    await expect(cta).toHaveAttribute("href", /\/learn\/prep-whole-numbers/);
    await expect(cta).toContainText(/start today'?s sitting/i);
  });

  test("Sitting 01 walks the 4-step desk to the close screen", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, {
      path: "/learn/prep-whole-numbers",
      answers: ["6,000"],
    });
    await expect(
      page.getByRole("heading", { name: /that.?s the sitting/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("link", { name: /jot it in the notebook/i })).toBeVisible();
  });

  test("Today is a personal home: profile, track map, notes", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("button", { name: /vibezz/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /track a/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /recent notes/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /pinned/i })).toHaveCount(0);
  });

  test("Learn leads with Track A and hides Legacy by default", async ({ page }) => {
    await page.goto("/learn");
    await expect(
      page.getByRole("heading", { name: /foundations/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /whole numbers/i }),
    ).toHaveAttribute("href", "/learn/prep-whole-numbers");
    await expect(page.getByRole("heading", { name: /size the book/i })).toHaveCount(0);
  });

  test("Legacy archive opens with the opt-in cookie", async ({ page, context }) => {
    await enableLegacy(context);
    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: /size the book/i })).toBeVisible();
  });

  test("Track A sittings 01–10 open the desk to Idea", async ({ page }) => {
    for (const slug of TRACK_A_SLUGS) {
      await page.goto(`/learn/${slug}`);
      await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(/^the idea$/i)).toBeVisible();
    }
  });

  test("Notebook saves, edits, and keeps a note", async ({ page }) => {
    await page.goto("/notebook");
    await page.goto("/notebook");
    await page.getByLabel(/new note/i).fill("Place value is digit times place.");
    await page.getByRole("button", { name: /save note/i }).click();
    await expect(page.getByText(/place value is digit times place/i)).toBeVisible();

    await page.getByRole("button", { name: /^edit$/i }).click();
    await page.getByLabel(/edit note/i).fill("Place value is digit times place, edited.");
    await page.getByRole("button", { name: /^save$/i }).click();
    await expect(page.getByText(/edited\./i)).toBeVisible();

    await page.goto("/learn/prep-whole-numbers");
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

    await page.goto("/pins");
    await expect(page.getByRole("heading", { name: /pinned/i })).toBeVisible();
  });
});

