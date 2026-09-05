import { expect, test } from "@playwright/test";
import { walkDesk } from "./deskWalk";
import { enableLegacy } from "./legacy";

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

  test("Notebook saves a note and Pins keeps a sitting", async ({ page }) => {
    await page.goto("/notebook");
    await page.getByLabel(/new note/i).fill("Place value is digit times place.");
    await page.getByRole("button", { name: /save note/i }).click();
    await expect(page.getByText(/place value is digit times place/i)).toBeVisible();

    await page.goto("/learn/prep-whole-numbers");
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

    await page.goto("/pins");
    await expect(page.getByRole("heading", { name: /pinned/i })).toBeVisible();
  });
});
