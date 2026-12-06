import { describe, expect, it } from "vitest";
import { createInitialState } from "./mastery";
import { buildTaskFeed, getDailyStats, getDueReviewNodes, pickInterleavedReviewNodeIds } from "./taskFeed";
import type { NodeMastery } from "./types";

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

const DAY = 86_400_000;

function masteredRecord(
  nodeId: string,
  now: number,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 30,
    reps: 5,
    lapses: 0,
    lastReviewedAt: now - DAY,
    dueAt: now + 20 * DAY,
    avgResponseMs: 4000,
    updatedAt: now,
    ...overrides,
  };
}

describe("pickInterleavedReviewNodeIds", () => {
  it("returns an empty queue when nothing is mastered", () => {
    const now = 5_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = {
      ...masteredRecord("place-value", now),
      status: "learning",
      masteryScore: 40,
    };
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([]);
  });

  it("repeats a single mastered topic until the sitting has five problems", () => {
    const now = 5_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = masteredRecord("place-value", now);
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([
      "place-value",
      "place-value",
      "place-value",
      "place-value",
      "place-value",
    ]);
  });

  it("breaks retrievability ties toward the most recently reviewed topic", () => {
    const now = 8_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 5,
      lastReviewedAt: now - DAY,
    });
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now, {
      stabilityDays: 10,
      lastReviewedAt: now - 2 * DAY,
    });
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([
      "place-value",
      "multi-digit-ops",
      "place-value",
      "multi-digit-ops",
      "place-value",
    ]);
  });

  it("leads with due topics, then pads and round-robins when fewer than five are distinct", () => {
    const now = 9_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now, {
      stabilityDays: 4,
      lastReviewedAt: now - 3 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["order-of-ops"] = masteredRecord("order-of-ops", now);
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
      "place-value",
      "multi-digit-ops",
    ]);
  });

  it("keeps exactly five distinct topics without repeating them", () => {
    const now = 9_500_000_000;
    const state = createInitialState(now);
    const ids = [
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
      "factors-multiples",
      "integers-negatives",
    ];
    ids.forEach((id, index) => {
      state.mastery[id] = masteredRecord(id, now, {
        lastReviewedAt: now - (index + 1) * DAY,
      });
    });
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([
      "integers-negatives",
      "factors-multiples",
      "order-of-ops",
      "multi-digit-ops",
      "place-value",
    ]);
  });

  it("returns every due topic, weakest first, once six or more are due", () => {
    const now = 11_000_000_000;
    const state = createInitialState(now);
    const ids = [
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
      "factors-multiples",
      "integers-negatives",
      "fraction-meaning",
      "fraction-add-sub",
    ];
    ids.forEach((id, index) => {
      state.mastery[id] = masteredRecord(id, now, {
        stabilityDays: 3,
        lastReviewedAt: now - (index + 1) * DAY,
        dueAt: now - DAY,
      });
    });
    expect(pickInterleavedReviewNodeIds(state, now)).toEqual([
      "fraction-add-sub",
      "fraction-meaning",
      "integers-negatives",
      "factors-multiples",
      "order-of-ops",
      "multi-digit-ops",
      "place-value",
    ]);
  });

  it("offers one interleaved sitting only when at least two topics are due", () => {
    const now = 12_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - DAY;
    state.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now, {
      stabilityDays: 4,
      lastReviewedAt: now - 3 * DAY,
      dueAt: now - DAY,
    });

    const feed = buildTaskFeed(state, now);
    const interleaved = feed.find((task) => task.id === "task-interleaved-review");
    expect(interleaved).toMatchObject({
      kind: "review",
      title: "Start Interleaved Review",
      href: "/session/review",
      badge: "Interleaved",
      priorityScore: 98,
    });
    expect(feed.filter((task) => task.id.startsWith("task-review-")).map((task) => task.nodeId)).toEqual([
      "place-value",
      "multi-digit-ops",
    ]);
    expect(feed[0]?.id).toBe("task-interleaved-review");

    delete state.mastery["multi-digit-ops"];
    const single = buildTaskFeed(state, now);
    expect(single.some((task) => task.id === "task-interleaved-review")).toBe(false);
    expect(single.find((task) => task.kind === "review")?.nodeId).toBe("place-value");
  });
});
