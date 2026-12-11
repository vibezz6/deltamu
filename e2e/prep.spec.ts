import { expect, test } from "@playwright/test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openClassicDesk } from "./classicDesk";
import { walkDesk } from "./deskWalk";
import { enableLegacy } from "./legacy";
import type { Page } from "@playwright/test";

async function openFieldJournal(page: Page) {
  await page.getByRole("tab", { name: /personal study notes/i }).click();
}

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
    await page.goto("/today");
    await openClassicDesk(page);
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
    await expect(page.getByLabel(/jot the reflect/i)).toBeVisible();
    await page.getByLabel(/jot the reflect/i).fill("Thousands carry the weight.");
    await page.getByRole("button", { name: /save to notebook/i }).click();
    await expect(page.getByText(/saved to the notebook/i)).toBeVisible();
    await page.getByRole("button", { name: /^done$/i }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 15_000 });
    await openClassicDesk(page);
    await expect(page.getByText(/^done$/i).first()).toBeVisible();
    await expect(page.getByText(/sitting 02 is next/i)).toBeVisible();
  });

  test("Today is a personal home: profile, track map, notes", async ({ page }) => {
    await page.goto("/today");
    await openClassicDesk(page);
    await expect(page.getByRole("button", { name: /vibezz/i })).toBeVisible({ timeout: 15_000 });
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
    test.setTimeout(90_000);
    for (const slug of TRACK_A_SLUGS) {
      await page.goto(`/learn/${slug}`);
      await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 25_000 });
      await expect(page.getByText(/^the idea$/i)).toBeVisible();
    }
  });

  test("Full walk Sitting 02 — sealed key D, progress honest", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, {
      path: "/learn/prep-fractions-parts-line",
      answers: ["3/4"],
    });
    await expect(
      page.getByRole("heading", { name: /that.?s the sitting/i }),
    ).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /^done$/i }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 15_000 });
  });

  test("Full walk Sitting 06 — ratio unit rate, key A", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, {
      path: "/learn/prep-ratio-rate",
      answers: ["2/3 cup/bowl"],
    });
    await expect(
      page.getByRole("heading", { name: /that.?s the sitting/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("/today is the personal flow and ritual does not block Start", async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/today/, { timeout: 15_000 });
    await openClassicDesk(page);
    await expect(page.getByRole("heading", { name: /open the hour/i })).toBeVisible();
    await expect(page.getByTestId("commitment-start")).toBeVisible();
    await page.getByTestId("commitment-start").click();
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/^the idea$/i)).toBeVisible();
  });

  test("A11y smoke: landmarks, sealed unlock named, active nav", async ({ page }) => {
    await page.goto("/today");
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(
      page.locator('nav[aria-label="Primary"] a[aria-current="page"]'),
    ).toContainText(/command center/i);

    await page.goto("/learn/prep-whole-numbers");
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    for (let step = 0; step < 12; step++) {
      const next = page.getByRole("button", { name: "Next →", exact: true });
      const check = page.getByRole("button", { name: /^check$/i });
      const radio = page.getByRole("radio").first();
      const gotIt = page.getByRole("button", { name: "Got it", exact: true });
      if (await gotIt.isVisible().catch(() => false)) {
        await gotIt.click();
        continue;
      }
      if (await check.isVisible().catch(() => false)) break;
      if (await radio.isVisible().catch(() => false)) {
        await radio.click();
        await check.click();
        break;
      }
      if (await next.isVisible().catch(() => false)) {
        await next.click();
        continue;
      }
      break;
    }
    await expect(
      page.getByRole("button", { name: /^check$/i }).or(page.getByRole("button", { name: /still shaky|next →/i })),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Backup exports, restores, and rejects corrupt files", async ({ page }) => {
    await page.goto("/notebook");
    await openFieldJournal(page);
    await page.getByLabel(/new note/i).fill("Round-trip note.");
    await page.getByRole("button", { name: /save note/i }).click();
    await expect(page.getByText(/round-trip note/i)).toBeVisible();

    await page.goto("/settings");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /export backup/i }).click();
    const download = await downloadPromise;
    const path = join(mkdtempSync(join(tmpdir(), "prep-")), "backup.json");
    await download.saveAs(path);
    const blob = JSON.parse(readFileSync(path, "utf8"));
    expect(blob.v).toBe(2);
    expect(JSON.stringify(blob)).toContain("Round-trip note.");

    await page.goto("/notebook");
    await openFieldJournal(page);
    await page.getByRole("button", { name: /^delete$/i }).click();
    await expect(page.getByText(/round-trip note/i)).toHaveCount(0);

    await page.goto("/settings");
    // Hydration marker: the backup-age line only renders client-side.
    await page.getByText(/backed up|no backup/i).waitFor({ timeout: 10_000 });
    await page.locator("#prep-import-file").setInputFiles(path);
    await expect(page.getByText(/backup restored/i)).toBeVisible();
    await page.goto("/notebook");
    await openFieldJournal(page);
    await expect(page.getByText(/round-trip note/i)).toBeVisible();

    const bad = join(mkdtempSync(join(tmpdir(), "prep-")), "bad.json");
    writeFileSync(bad, "{nope");
    await page.goto("/settings");
    await page.locator("#prep-import-file").setInputFiles(bad);
    await expect(page.getByText(/not a prep backup|could not read/i)).toBeVisible();
  });

  test("Notebook saves, edits, and keeps a note", async ({ page }) => {
    await page.goto("/notebook");
    await openFieldJournal(page);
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

  test("Cold /today opens target + commitment + outline + Idea entry", async ({ page }) => {
    await page.goto("/today");
    await openClassicDesk(page);
    const cta = page.getByTestId("continue-cta");
    await expect(cta).toBeVisible();
    const target = await cta.getAttribute("data-open-target");
    expect(target?.length).toBeGreaterThan(0);
    await expect(page.getByTestId("commitment")).toBeVisible();
    await expect(page.getByTestId("track-map")).toBeVisible();
    await cta.click();
    await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("outline-proceed")).toBeVisible();
    await page.getByTestId("outline-proceed").click();
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/^the idea$/i)).toBeVisible();
  });

  test("Full walk Sitting 04 — decimals, key B", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, {
      path: "/learn/prep-decimals-fractions",
      answers: ["8/100"],
    });
    await expect(
      page.getByRole("heading", { name: /that.?s the sitting/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/watch for next time/i)).toBeVisible();
    await page.getByRole("button", { name: /^done$/i }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 15_000 });
  });

  test("Full walk Sitting 09 — five sentences, key B, Notes path", async ({ page }) => {
    test.setTimeout(120_000);
    await walkDesk(page, {
      path: "/learn/prep-write-five-sentences",
      answers: [
        "A ratio compares two quantities in a fixed order, like 2 cups water to 1 cup rice.",
      ],
    });
    await expect(
      page.getByRole("heading", { name: /that.?s the sitting/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel(/jot the reflect/i)).toBeVisible();
    await page.getByLabel(/jot the reflect/i).fill("My hardest sentence was the definition.");
    await page.getByRole("button", { name: /save to notebook/i }).click();
    await expect(page.getByText(/saved to the notebook/i)).toBeVisible();
    await page.goto("/notebook");
    await openFieldJournal(page);
    await expect(page.getByText(/hardest sentence/i)).toBeVisible();
    await expect(page.getByText(/Write 5 clear sentences/i)).toBeVisible();
  });

  test("Resume keeps outline + desk place after reload, no leakage", async ({ page }) => {
    await page.goto("/learn/prep-whole-numbers");
    await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
    const outline = await page.getByTestId("outline").textContent();
    expect(outline).not.toContain("6,000");
  });

  test("Print sheet exists with numbered Try, no Check answers", async ({ page }) => {
    await page.goto("/learn/prep-whole-numbers");
    await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
    const sheet = page.getByTestId("print-sheet");
    expect(await sheet.count()).toBe(1);
    const text = await sheet.textContent();
    expect(text).toContain("Sitting 01");
    expect(text).toContain("Goal:");
    expect(text).not.toContain("6,000");
    await page.emulateMedia({ media: "print" });
    expect(await page.getByTestId("print-sheet").count()).toBe(1);
    await page.emulateMedia({ media: "screen" });
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
  });

  test("Keyboard open path: commitment and outline proceed are operable", async ({ page }) => {
    await page.goto("/today");
    await openClassicDesk(page);
    await expect(page.getByTestId("commitment-start")).toBeVisible();
    await page.getByTestId("commitment-start").focus();
    await expect(page.getByTestId("commitment-start")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("outline")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("outline-proceed").focus();
    await expect(page.getByTestId("outline-proceed")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });
  });
});

