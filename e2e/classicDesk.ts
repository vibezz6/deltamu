import { expect, type Page } from "@playwright/test";

/** Expand the collapsed Classic Paper-First Desk <details> archive on /today. */
export async function openClassicDesk(page: Page) {
  const summary = page.locator("summary", {
    hasText: /classic (paper-first )?desk/i,
  });
  await expect(summary).toBeVisible({ timeout: 15_000 });
  const details = summary.locator("..");
  if ((await details.getAttribute("open")) === null) {
    await summary.getByText(/classic (paper-first )?desk/i).click();
    await expect(details).toHaveAttribute("open", "");
  }
}
