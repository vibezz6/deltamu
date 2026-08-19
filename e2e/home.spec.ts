import { expect, test } from "@playwright/test";

test("continue home is one click to a lesson", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Continue" })).toBeVisible();
  const cta = page.getByTestId("continue-cta");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", /\/learn\/.+/);

  await expect(page.getByRole("heading", { name: "Welcome back" })).toHaveCount(0);
  await expect(page.getByText(/no scores, no streaks/i)).toHaveCount(0);
});

test("unsigned continue follows this-device progress", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "simplework_progress",
      value: "1|integers-absolute-value|integers-absolute-value",
      url: "http://127.0.0.1:8080",
    },
  ]);
  await page.goto("/dashboard");
  await expect(page.getByTestId("continue-cta")).toHaveAttribute(
    "href",
    /\/learn\/number-line-negatives/,
  );
});
