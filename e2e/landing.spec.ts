import { expect, test } from "@playwright/test";
import { enableLegacy } from "./legacy";

test("landing page shows the calm headline and entry CTAs", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /chart mathematics from foundations to calculus i/i }),
  ).toBeVisible();

  const diagnosticCta = page.getByRole("link", { name: /start free diagnostic/i });
  await expect(diagnosticCta).toBeVisible();
  await expect(diagnosticCta).toHaveAttribute("href", "/diagnostic");

  const todayCta = page.getByRole("link", { name: /enter command center/i });
  await expect(todayCta).toBeVisible();
  await expect(todayCta).toHaveAttribute("href", "/today");

  await expect(page.getByText(/obsidian mathematical operating system/i)).toBeVisible();

  const mapCta = page.getByRole("link", { name: /explore universe/i });
  await expect(mapCta).toBeVisible();
  await expect(mapCta).toHaveAttribute("href", "/map?view=universe");
});

test("learn home lists English and Math only", async ({ page, context }) => {
  await enableLegacy(context);
  await page.goto("/learn");

  await expect(page.getByRole("heading", { name: /english from zero/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /math from zero/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lessons" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^CS$/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /computer science/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^Science$/i })).toHaveCount(0);
});

test("unsigned learn lists the seeded catalog", async ({ page, context }) => {
  await enableLegacy(context);
  await page.goto("/learn");

  await expect(page.getByRole("link", { name: /nouns/i })).toHaveAttribute(
    "href",
    "/learn/english-nouns-names",
  );
  await expect(page.getByRole("heading", { name: /size the book/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /adult money/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^odds$/i })).toBeVisible();
  await expect(page.getByText(/\$30 risk/i)).toBeVisible();
  await expect(page.getByText(/dollars = stop_pts/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /points/i }).first()).toHaveAttribute(
    "href",
    "/learn/points-times-value",
  );
  await expect(page.getByRole("heading", { name: "Number Sense" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /factors, multiples & divisibility/i }),
  ).toHaveAttribute("href", "/learn/factors-multiples");
  await expect(page.getByRole("link", { name: /prime factorization/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /histograms/i })).toBeVisible();
});

test("unsigned factors-multiples opens the desk", async ({ page }) => {
  await page.goto("/learn/factors-multiples");
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /factors/i })).toBeVisible();
});

test("unsigned catalog marks a completed sample", async ({ page, context }) => {
  await enableLegacy(context);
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
