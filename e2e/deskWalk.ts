import { expect, type Page } from "@playwright/test";

const LESSON = "/learn/integers-absolute-value";

async function clickNext(page: Page) {
  await page.getByRole("button", { name: "Next →", exact: true }).click();
}

function actions(page: Page) {
  return {
    next: page.getByRole("button", { name: "Next →", exact: true }),
    check: page.getByRole("button", { name: /^check$/i }),
    show: page.getByRole("button", { name: /show solution/i }),
    gotIt: page.getByRole("button", { name: "Got it", exact: true }),
    saved: page.getByRole("heading", { name: /that.?s the sitting/i }),
    shaky: page.getByRole("button", { name: /still shaky/i }),
    seeIt: page.getByRole("button", { name: /i see it/i }),
  };
}

/** Advance whatever is on the desk until the close screen or a stop condition. */
export async function walkDesk(
  page: Page,
  {
    path = LESSON,
    answers = ["9"],
    until,
  }: {
    path?: string;
    answers?: string[];
    until?: () => Promise<boolean>;
  } = {},
): Promise<void> {
  await page.goto(path);
  await expect(page.getByTestId("desk-progress")).toBeVisible({ timeout: 15_000 });

  let answerAt = 0;
  for (let step = 0; step < 40; step++) {
    const ui = actions(page);
    if (until && (await until())) return;
    if (await ui.saved.isVisible().catch(() => false)) return;

    await expect(
      ui.check.or(ui.show).or(ui.gotIt).or(ui.next).or(ui.shaky).or(ui.seeIt).or(ui.saved),
    ).toBeVisible({
      timeout: 10_000,
    });

    if (until && (await until())) return;
    if (await ui.saved.isVisible().catch(() => false)) return;

    if (await ui.check.isVisible()) {
      const answer = answers[answerAt];
      if (!answer) throw new Error("walkDesk ran out of check answers");
      await page.getByRole("radio", { name: answer, exact: true }).click();
      await ui.check.click();
      await expect(ui.shaky.or(ui.next)).toBeVisible({ timeout: 10_000 });
      if (await ui.shaky.isVisible()) await ui.shaky.click();
      else await clickNext(page);
      answerAt += 1;
      continue;
    }

    if (await ui.show.isVisible()) {
      // Review still hides the solution; the math desk no longer does.
      await ui.show.click();
      await clickNext(page);
      continue;
    }

    if (await ui.gotIt.isVisible()) {
      await ui.gotIt.click();
      await clickNext(page);
      continue;
    }

    if (await ui.next.isVisible()) {
      await clickNext(page);
      continue;
    }

    throw new Error(`walkDesk stuck at step ${step}`);
  }

  throw new Error("walkDesk exceeded the step guard");
}

export async function walkToFirstAttempt(page: Page, path = LESSON): Promise<void> {
  await walkDesk(page, {
    path,
    until: async () => actions(page).gotIt.isVisible(),
  });
  await expect(actions(page).gotIt).toBeVisible();
}
