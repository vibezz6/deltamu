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

test("unsigned catalog marks a completed sample", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "simplework_progress",
      value: "1|integers-absolute-value|integers-absolute-value",
      url: "http://127.0.0.1:8080",
    },
  ]);
  await page.goto("/learn");
  await expect(page.getByText(/^done$/i)).toBeVisible();
});
