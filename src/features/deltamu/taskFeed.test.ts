import { describe, expect, it } from "vitest";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "./graph";
import { createInitialState } from "./mastery";
import {
  buildTaskFeed,
  calculusTrackStats,
  formatCalculusReadiness,
  getDailyStats,
  getDueReviewNodes,
  pickInterleavedReviewNodeIds,
  pickMixedQuizNodeIds,
} from "./taskFeed";
import type { DeltaMuState, NodeMastery } from "./types";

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

function idsInTier(tier: number): string[] {
  return KNOWLEDGE_GRAPH.filter((node) => node.tier === tier).map((node) => node.id);
}

function masterTier(state: DeltaMuState, tier: number, now: number) {
  for (const node of KNOWLEDGE_GRAPH) {
    if (node.tier !== tier) continue;
    state.mastery[node.id] = masteredRecord(node.id, now);
  }
}

describe("calculusTrackStats", () => {
  it("counts Tiers 1–9 as 54 topics and leaves Tier 10 out of readiness", () => {
    const now = 6_000_000_000;
    const fresh = createInitialState(now);
    expect(CALCULUS_TRACK_TIERS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(KNOWLEDGE_GRAPH.length).toBe(57);
    expect(getDailyStats(fresh, now).totalNodes).toBe(57);

    const stats = calculusTrackStats(fresh);
    expect(stats.total).toBe(54);
    expect(stats.tiers.reduce((sum, tier) => sum + tier.total, 0)).toBe(54);
    expect(stats.tiers.map((tier) => tier.tier)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const tier of stats.tiers) {
      expect(tier.title).toBe(TIER_LABELS[tier.tier].title);
      expect(tier.mastered).toBe(0);
    }
    expect(stats.mastered).toBe(0);
    expect(stats.readinessPct).toBe(0);
    expect(stats.bottleneck).toMatchObject({
      tier: 1,
      title: "Tier 1 · Foundations",
      mastered: 0,
    });
    expect(formatCalculusReadiness(stats)).toBe(
      "0 → Calculus readiness · 0% · 0 / 54 topics · Next: Tier 1 · Foundations",
    );

    const tier10Only = createInitialState(now);
    masterTier(tier10Only, 10, now);
    const untouched = calculusTrackStats(tier10Only);
    expect(untouched.mastered).toBe(0);
    expect(untouched.readinessPct).toBe(0);
    expect(untouched.total).toBe(54);
    expect(untouched.bottleneck?.tier).toBe(1);
    expect(idsInTier(10)).toHaveLength(3);
  });

  it("moves the bottleneck to Tier 2 once Tier 1 is mastered", () => {
    const now = 6_100_000_000;
    const state = createInitialState(now);
    masterTier(state, 1, now);
    const stats = calculusTrackStats(state);
    expect(stats.mastered).toBe(5);
    expect(stats.readinessPct).toBe(9);
    expect(stats.bottleneck).toMatchObject({
      tier: 2,
      title: "Tier 2 · Fractions & Decimals",
      mastered: 0,
    });
    expect(formatCalculusReadiness(stats)).toBe(
      "0 → Calculus readiness · 9% · 5 / 54 topics · Next: Tier 2 · Fractions & Decimals",
    );
  });

  it("reaches 100% with a clear bottleneck at 54/54, ignoring Tier 10", () => {
    const now = 6_200_000_000;
    const state = createInitialState(now);
    for (const tier of CALCULUS_TRACK_TIERS) masterTier(state, tier, now);
    const stats = calculusTrackStats(state);
    expect(stats.mastered).toBe(54);
    expect(stats.readinessPct).toBe(100);
    expect(stats.bottleneck).toBeNull();
    expect(formatCalculusReadiness(stats)).toBe(
      "0 → Calculus readiness · 100% · 54 / 54 topics · Next: Calculus ready",
    );
    expect(KNOWLEDGE_GRAPH.filter((node) => node.tier === 10).every((node) => !state.mastery[node.id])).toBe(
      true,
    );
  });
});

describe("pickMixedQuizNodeIds", () => {
  const fallback = ["place-value", "multi-digit-ops", "order-of-ops"];

  it("keeps the unfiltered quiz, including the three-node fallback", () => {
    const now = 6_300_000_000;
    const fresh = createInitialState(now);
    expect(pickMixedQuizNodeIds(fresh)).toEqual(fallback);
    expect(pickMixedQuizNodeIds(fresh, 5, undefined, now)).toEqual(fallback);
    expect(pickMixedQuizNodeIds(fresh, 5, 0, now)).toEqual(fallback);
    expect(pickMixedQuizNodeIds(fresh, 5, 11, now)).toEqual(fallback);
    expect(pickMixedQuizNodeIds(fresh, 5, 1.5, now)).toEqual(fallback);
    expect(pickMixedQuizNodeIds(fresh, 5, Number.NaN, now)).toEqual(fallback);

    const state = createInitialState(now);
    state.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 30,
      lastReviewedAt: now - DAY,
      dueAt: now + 10 * DAY,
    });
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now, {
      stabilityDays: 1,
      lastReviewedAt: now - 12 * DAY,
      dueAt: now + 10 * DAY,
    });
    state.mastery["matrix-operations"] = masteredRecord("matrix-operations", now, {
      stabilityDays: 1,
      lastReviewedAt: now - 20 * DAY,
      dueAt: now + 10 * DAY,
    });
    expect(pickMixedQuizNodeIds(state, 5, undefined, now)).toEqual([
      "matrix-operations",
      "multi-digit-ops",
      "place-value",
    ]);
    expect(pickMixedQuizNodeIds(state, 5, 11, now)).toEqual([
      "matrix-operations",
      "multi-digit-ops",
      "place-value",
    ]);
    const tier1 = pickMixedQuizNodeIds(state, 5, 1, now);
    expect(tier1).not.toContain("matrix-operations");
    expect(tier1.every((id) => idsInTier(1).includes(id))).toBe(true);
  });

  it("returns five Tier 5 ids and round-robins Tiers 8 and 10 up to five", () => {
    const now = 6_400_000_000;
    const state = createInitialState(now);
    const tier5 = idsInTier(5);
    const tier8 = idsInTier(8);
    const tier10 = idsInTier(10);
    expect(tier5.length).toBeGreaterThanOrEqual(5);
    expect(tier8).toHaveLength(4);
    expect(tier10).toHaveLength(3);

    expect(pickMixedQuizNodeIds(state, 5, 5, now)).toEqual(tier5.slice(0, 5));
    expect(pickMixedQuizNodeIds(state, 5, 8, now)).toEqual([...tier8, tier8[0]]);
    expect(pickMixedQuizNodeIds(state, 5, 10, now)).toEqual([...tier10, tier10[0], tier10[1]]);

    for (const tier of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const pool = idsInTier(tier);
      const picked = pickMixedQuizNodeIds(state, 5, tier, now);
      expect(picked).toHaveLength(5);
      expect(new Set(picked).size).toBe(Math.min(5, pool.length));
      for (const id of picked) expect(pool).toContain(id);
    }
  });

  it("orders a tier as due mastered, learning, available, other mastered, then locked", () => {
    const now = 6_500_000_000;
    const state = createInitialState(now);
    state.mastery["fraction-meaning"] = masteredRecord("fraction-meaning", now, {
      stabilityDays: 40,
      lastReviewedAt: now - DAY,
      dueAt: now - DAY,
    });
    state.mastery["decimal-place-ops"] = masteredRecord("decimal-place-ops", now, {
      stabilityDays: 1,
      lastReviewedAt: now - 10 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["fraction-mul-div"] = {
      ...masteredRecord("fraction-mul-div", now),
      status: "learning",
      masteryScore: 40,
      dueAt: null,
    };
    state.mastery["fractions-decimals-conv"] = masteredRecord("fractions-decimals-conv", now, {
      stabilityDays: 40,
      lastReviewedAt: now - DAY,
      dueAt: now + 20 * DAY,
    });

    expect(pickMixedQuizNodeIds(state, 6, 2, now)).toEqual([
      "decimal-place-ops",
      "fraction-meaning",
      "fraction-mul-div",
      "fraction-add-sub",
      "fractions-decimals-conv",
      "signed-arithmetic",
    ]);
  });
});
