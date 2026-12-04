import { describe, expect, it } from "vitest";
import { createInitialState } from "./mastery";
import { buildTaskFeed, getDailyStats, getDueReviewNodes } from "./taskFeed";

describe("DeltaMu Task Feed & Daily Stats", () => {
  it("starts with Diagnostic + Place Value on a clean state", () => {
    const state = createInitialState(1000);
    const feed = buildTaskFeed(state, 2000);
    expect(feed[0]?.kind).toBe("diagnostic");
    expect(feed.some((t) => t.nodeId === "place-value")).toBe(true);
  });

  it("surfaces overdue mastered concepts as high-priority reviews", () => {
    const now = 10_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 5 * 86400_000;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 2,
      reps: 3,
      lapses: 0,
      lastReviewedAt: now - 4 * 86400_000,
      dueAt: now - 2 * 86400_000,
      avgResponseMs: 11000,
      updatedAt: now - 4 * 86400_000,
    };

    const due = getDueReviewNodes(state, now);
    expect(due).toHaveLength(1);
    expect(due[0]?.node.id).toBe("place-value");

    const feed = buildTaskFeed(state, now);
    expect(feed[0]?.kind).toBe("review");
    expect(feed[0]?.nodeId).toBe("place-value");
  });

  it("aggregates today XP and streak correctly", () => {
    const now = new Date("2026-12-03T18:00:00Z").getTime();
    const state = createInitialState(now);
    state.events = [
      {
        id: "e1",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 7000,
        fluency: "fast",
        xpEarned: 20,
        createdAt: now - 1000,
      },
      {
        id: "e2",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 7000,
        fluency: "fast",
        xpEarned: 15,
        createdAt: now - 86400_000,
      },
    ];
    const stats = getDailyStats(state, now);
    expect(stats.todayXp).toBe(20);
    expect(stats.totalXp).toBe(35);
    expect(stats.streakDays).toBe(2);
  });
});
