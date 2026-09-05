import type { BrowserContext } from "@playwright/test";

/**
 * Opt into the Legacy archive (old Simplework catalog), hidden by default.
 * Specs asserting the old catalog call this before visiting /learn.
 */
export async function enableLegacy(context: BrowserContext) {
  await context.addCookies([
    {
      name: "prep_show_legacy",
      value: "1",
      url: "http://127.0.0.1:8080",
    },
  ]);
}
