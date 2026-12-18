import { expect, test } from "@playwright/test";

test.describe("Malex core UI", () => {
  test("branding, primary nav active state, and zero console errors", async ({ page }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await expect(page).toHaveTitle(/Malex/);

    await page.goto("/today");
    const primaryNav = page.locator('nav[aria-label="Primary"]');
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Today");

    await primaryNav.getByRole("link", { name: "Map" }).click();
    await expect(page).toHaveURL(/\/map/, { timeout: 15_000 });
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Map", { timeout: 15_000 });

    await primaryNav.getByRole("link", { name: "Review" }).click();
    await expect(page).toHaveURL(/\/review/, { timeout: 15_000 });
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Review", { timeout: 15_000 });

    expect(pageErrors).toEqual([]);
  });

  test("study session loads with zero KaTeX errors", async ({ page }) => {
    await page.goto("/session/place-value");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("settings exposes Malex backup export and persists theme", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("button", { name: "Export Malex backup" })).toBeVisible();

    await page.getByRole("radio", { name: "Dark" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });

  test("mentor, labs, notebook, and diagnostic render cleanly", async ({ page }) => {
    test.setTimeout(90_000);
    for (const route of ["/mentor", "/labs", "/notebook", "/diagnostic"]) {
      await page.goto(route);
      await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }
  });
});
