import { describe, expect, it } from "vitest";
import { createInitialState } from "./mastery";
import {
  computeScoreboardMetrics,
  rankScoreboardEntries,
  toSafeDisplayName,
  type ScoreboardEntry,
} from "./scoreboard";
import type { DeltaMuState } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("toSafeDisplayName", () => {
  it("prefers trimmed displayName and caps at 40 characters", () => {
    expect(toSafeDisplayName("  Alex  ", "alex@example.com")).toBe("Alex");
    const long = "A".repeat(55);
    expect(toSafeDisplayName(long, "alex@example.com")).toHaveLength(40);
  });

  it("strips email domain when displayName is missing and never exposes @", () => {
    expect(toSafeDisplayName(null, "alex@users.deltamu.app")).toBe("alex");
    expect(toSafeDisplayName("", "jordan.doe@gmail.com")).toBe("jordan.doe");
    expect(toSafeDisplayName(null, "alex@gmail.com")).not.toContain("@");
  });

  it("falls back to Learner when both displayName and email are empty", () => {
    expect(toSafeDisplayName(null, null)).toBe("Learner");
    expect(toSafeDisplayName("   ", "   ")).toBe("Learner");
  });
});

describe("computeScoreboardMetrics", () => {
  it("separates 7-day weeklyXp from older all-time events and tracks mastery & lastActiveAt", () => {
    const now = new Date("2026-12-03T18:00:00Z").getTime();
    const base = createInitialState();
    const state: DeltaMuState = {
      ...base,
      mastery: {
        ...base.mastery,
        "place-value": {
          nodeId: "place-value",
          status: "mastered",
          masteryScore: 95,
          stabilityDays: 10,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 1000,
          dueAt: now + 5 * DAY_MS,
          avgResponseMs: 3200,
          updatedAt: now - 1000,
        },
      },
      events: [
        {
          id: "ev-today",
          nodeId: "place-value",
          kind: "lesson",
          correct: true,
          responseMs: 2500,
          fluency: "fast",
          xpEarned: 15,
          createdAt: now - 1000,
        },
        {
          id: "ev-3d",
          nodeId: "place-value",
          kind: "lesson",
          correct: true,
          responseMs: 3000,
          fluency: "accurate",
          xpEarned: 10,
          createdAt: now - 2 * DAY_MS,
        },
        {
          id: "ev-10d",
          nodeId: "place-value",
          kind: "diagnostic",
          correct: true,
          responseMs: 4000,
          fluency: "accurate",
          xpEarned: 25,
          createdAt: now - 10 * DAY_MS,
        },
      ],
    };

    const metrics = computeScoreboardMetrics(state, now);
    expect(metrics.todayXp).toBe(15);
    expect(metrics.weeklyXp).toBe(25);
    expect(metrics.totalXp).toBe(50);
    expect(metrics.masteredCount).toBe(1);
    expect(metrics.lastActiveAt).toBe(now - 1000);
  });
});

describe("rankScoreboardEntries", () => {
  const alex: ScoreboardEntry = {
    entryKey: "self",
    displayName: "Alex",
    weeklyXp: 80,
    todayXp: 25,
    totalXp: 120,
    masteredCount: 4,
    totalNodes: 32,
    streakDays: 3,
    lastActiveAt: 1000,
    isCurrentUser: true,
  };

  const sam: ScoreboardEntry = {
    entryKey: "learner-1",
    displayName: "Sam",
    weeklyXp: 40,
    todayXp: 10,
    totalXp: 210,
    masteredCount: 8,
    totalNodes: 32,
    streakDays: 5,
    lastActiveAt: 900,
    isCurrentUser: false,
  };

  const jordan: ScoreboardEntry = {
    entryKey: "learner-2",
    displayName: "Jordan",
    weeklyXp: 80,
    todayXp: 35,
    totalXp: 100,
    masteredCount: 3,
    totalNodes: 32,
    streakDays: 2,
    lastActiveAt: 1100,
    isCurrentUser: false,
  };

  it("ranks by weeklyXp then todayXp in week mode without mutating input", () => {
    const input = [alex, sam, jordan];
    const ranked = rankScoreboardEntries(input, "week");
    expect(ranked.map((e) => e.displayName)).toEqual(["Jordan", "Alex", "Sam"]);
    expect(input.map((e) => e.displayName)).toEqual(["Alex", "Sam", "Jordan"]);
  });

  it("ranks by totalXp then masteredCount in all-time mode", () => {
    const ranked = rankScoreboardEntries([alex, sam, jordan], "all");
    expect(ranked.map((e) => e.displayName)).toEqual(["Sam", "Alex", "Jordan"]);
  });
});
