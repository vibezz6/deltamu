import { expect, test } from "@playwright/test";

test("landing page shows the calm headline and entry CTAs", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /a quiet place to actually learn math\./i }),
  ).toBeVisible();

  await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("learn home is math-only", async ({ page }) => {
  await page.goto("/learn");

  await expect(page.getByRole("heading", { name: "Pick a track" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Math" })).toBeVisible();
  await expect(page.getByText(/cs|science/i)).toHaveCount(0);
});
