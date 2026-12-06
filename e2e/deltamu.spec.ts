import { expect, test } from "@playwright/test";

test.describe("DeltaMu core UI", () => {
  test("header tabs update active state immediately across client navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");

    const nav = page.locator('nav[aria-label="Primary"]');
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Today");

    await nav.getByRole("link", { name: "Map", exact: true }).click();
    await expect(page).toHaveURL(/\/map/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Map");

    await nav.getByRole("link", { name: "Review", exact: true }).click();
    await expect(page).toHaveURL(/\/review/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Review");

    await nav.getByRole("link", { name: "Notebook", exact: true }).click();
    await expect(page).toHaveURL(/\/notebook/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Notebook");

    await nav.getByRole("link", { name: "Today", exact: true }).click();
    await expect(page).toHaveURL(/\/today/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText("Today");
    await expect(page.getByRole("heading", { name: /weekly standings/i })).toBeVisible();
  });

  test("lesson session shows right/wrong feedback cleanly with 0 KaTeX errors", async ({
    page,
  }) => {
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await page.getByRole("button", { name: "Insert square root" }).click();
    await page.getByRole("button", { name: "Insert pi" }).click();
    await expect(answer).toHaveValue("√π");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("group", { name: "Math symbols" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Insert exponent" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const firstOption = page.getByRole("button", { name: /^Option 1:/i });
    await expect(firstOption).toBeVisible();
    await firstOption.click();

    await expect(
      page
        .getByText(/^Correct$/)
        .or(page.getByText(/not quite — correct answer is/i)),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /next problem|finish session/i }),
    ).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("personal math vault shows frontier, branch depth, and upper math without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map");

    await expect(page.getByRole("heading", { name: "Personal Math Vault" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Vault summary" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Active mathematical frontier" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Branch depth" })).toBeVisible();
    await expect(page.getByText("Ready to build")).toBeVisible();
    await expect(page.getByRole("button", { name: /Algebra II branch/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Trigonometry & Precalculus branch/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Calculus branch/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Linear Algebra branch/ })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: /Algebra II branch/ }).click();
    await expect(page.getByRole("button", { name: /Quadratic Formula/ })).toBeVisible();
    await page.getByRole("button", { name: "All branches" }).click();
    await expect(page.getByRole("button", { name: /Place Value/ })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("region", { name: "Branch depth" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Active mathematical frontier" })).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });
});
