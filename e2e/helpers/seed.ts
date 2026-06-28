import type { Page } from "@playwright/test";

export interface SeedBaseOptions {
  storageKeys?: Record<string, string>;
  uiMode?: "simple" | "full";
  stemFocus?: "math" | "cs";
}

/** Base onboarding + progress seed for full-profile e2e. */
export async function seedBase(page: Page, options: SeedBaseOptions | Record<string, string> = {}): Promise<void> {
  const storageKeys =
    "storageKeys" in options || "uiMode" in options || "stemFocus" in options
      ? (options as SeedBaseOptions).storageKeys ?? {}
      : (options as Record<string, string>);
  const uiMode =
    "uiMode" in options ? (options as SeedBaseOptions).uiMode : undefined;
  const stemFocus =
    "stemFocus" in options ? (options as SeedBaseOptions).stemFocus : undefined;

  await page.addInitScript(
    ({ keys, mode, focus }) => {
      // E2E: bypass the "think on paper" dwell gates so a full lesson walks fast.
      localStorage.setItem("learnv2_e2e_fastdwell", "1");
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({
          state: {
            onboardingCompleted: true,
            theme: "dark",
            satTestDate: "2026-08-22",
            placementGoal: "sat",
            uiMode: mode ?? "full",
            stemFocus: focus ?? null,
          },
          version: 0,
        }),
      );
      localStorage.setItem(
        "learnv2_progress",
        JSON.stringify({
          state: {
            data: {
              nodes: {},
              spacedRepetition: {},
              dailyMinutes: {},
              streaks: { current: 0, longest: 0, lastStudyDate: null },
              totalXp: 0,
              totalStudyMinutes: 0,
              levelUpPending: null,
              dailyGoal: 30,
              dailyChallenges: {},
              reviewStreak: { current: 0, longest: 0, lastReviewDate: null },
              recentlyVisited: [],
              dailyReviews: {},
            },
          },
          version: 0,
        }),
      );
      for (const [key, value] of Object.entries(keys)) {
        localStorage.setItem(key, value);
      }
    },
    { keys: storageKeys, mode: uiMode, focus: stemFocus },
  );
}

export function mistakeEntries(
  skillId: string,
  count: number,
  category = "Linear equations",
): string {
  const now = Date.now();
  const entries = Array.from({ length: count }, (_, i) => ({
    id: `m${skillId}-${i}`,
    date: "2026-06-14",
    section: "math",
    skillId,
    category,
    note: "e2e",
    createdAt: now - i * 1000,
  }));
  return JSON.stringify(entries);
}

export const DESKTOP_VIEWPORT = { width: 1280, height: 800 } as const;

/** Onboarding seed for public-profile e2e (no SAT/college prefs). */
export async function seedPublic(
  page: Page,
  storageKeys: Record<string, string> = {},
): Promise<void> {
  await seedBase(page, {
    uiMode: "simple",
    storageKeys: {
      learnv2_preferences: JSON.stringify({
        state: { onboardingCompleted: true, theme: "dark", uiMode: "simple" },
        version: 0,
      }),
      ...storageKeys,
    },
  });
}

function todayUtcDateString(): string {
  const today = new Date();
  return `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}-${String(today.getUTCDate()).padStart(2, "0")}`;
}

/** Progress seed with SRS items due today (defaults to m1). */
export function reviewQueueProgress(nodeIds: string[] = ["m1"]): string {
  const todayStr = todayUtcDateString();
  const nodes = Object.fromEntries(
    nodeIds.map((nodeId) => [
      nodeId,
      {
        completedAt: "2026-01-01T12:00:00.000Z",
        startedAt: "2026-01-01T11:00:00.000Z",
        timeSpentMinutes: 20,
        quizScores: [85],
        quizHistory: [],
      },
    ]),
  );
  const spacedRepetition = Object.fromEntries(
    nodeIds.map((nodeId) => [
      nodeId,
      {
        nodeId,
        currentIntervalIndex: 0,
        scheduledReviews: [{ scheduledDate: todayStr, completedDate: null }],
      },
    ]),
  );

  return JSON.stringify({
    state: {
      data: {
        nodes,
        spacedRepetition,
        dailyMinutes: {},
        streaks: { current: 0, longest: 0, lastStudyDate: null },
        totalXp: 90,
        totalStudyMinutes: 20,
        levelUpPending: null,
        dailyGoal: 30,
        dailyChallenges: {},
        reviewStreak: { current: 0, longest: 0, lastReviewDate: null },
        recentlyVisited: [],
        dailyReviews: {},
      },
    },
    version: 0,
  });
}
