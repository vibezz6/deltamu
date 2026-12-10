import { describe, expect, it } from "vitest";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "./graph";
import { createInitialState, recordAttempt } from "./mastery";
import {
  aggregateQuizDiagnostics,
  buildTaskFeed,
  calculusTrackStats,
  formatCalculusReadiness,
  formatFireCreditSummary,
  formatQueueMinutes,
  formatXpGain,
  getDailyStats,
  getDueReviewNodes,
  getLatestQuizBreakdown,
  getRecentQuizMissedNodeIds,
  pickInterleavedReviewNodeIds,
  pickMixedQuizNodeIds,
  summarizeDailyQueue,
} from "./taskFeed";
import type { DeltaMuState, NodeMastery, StudyEvent } from "./types";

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
  it("counts Tiers 1–9 as 60 topics and leaves Tier 10 out of readiness", () => {
    const now = 6_000_000_000;
    const fresh = createInitialState(now);
    expect(CALCULUS_TRACK_TIERS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(KNOWLEDGE_GRAPH.length).toBe(63);
    expect(getDailyStats(fresh, now).totalNodes).toBe(63);

    const stats = calculusTrackStats(fresh);
    expect(stats.total).toBe(60);
    expect(stats.tiers.reduce((sum, tier) => sum + tier.total, 0)).toBe(60);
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
      "0 → Calculus readiness · 0% · 0 / 60 topics · Next: Tier 1 · Foundations",
    );

    const tier10Only = createInitialState(now);
    masterTier(tier10Only, 10, now);
    const untouched = calculusTrackStats(tier10Only);
    expect(untouched.mastered).toBe(0);
    expect(untouched.readinessPct).toBe(0);
    expect(untouched.total).toBe(60);
    expect(untouched.bottleneck?.tier).toBe(1);
    expect(idsInTier(10)).toHaveLength(3);
  });

  it("moves the bottleneck to Tier 2 once Tier 1 is mastered", () => {
    const now = 6_100_000_000;
    const state = createInitialState(now);
    masterTier(state, 1, now);
    const stats = calculusTrackStats(state);
    expect(stats.mastered).toBe(5);
    expect(stats.readinessPct).toBe(8);
    expect(stats.bottleneck).toMatchObject({
      tier: 2,
      title: "Tier 2 · Fractions & Decimals",
      mastered: 0,
    });
    expect(formatCalculusReadiness(stats)).toBe(
      "0 → Calculus readiness · 8% · 5 / 60 topics · Next: Tier 2 · Fractions & Decimals",
    );
  });

  it("reaches 100% with a clear bottleneck at 60/60, ignoring Tier 10", () => {
    const now = 6_200_000_000;
    const state = createInitialState(now);
    for (const tier of CALCULUS_TRACK_TIERS) masterTier(state, tier, now);
    const stats = calculusTrackStats(state);
    expect(stats.mastered).toBe(60);
    expect(stats.readinessPct).toBe(100);
    expect(stats.bottleneck).toBeNull();
    expect(formatCalculusReadiness(stats)).toBe(
      "0 → Calculus readiness · 100% · 60 / 60 topics · Next: Calculus ready",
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

  it("returns five Tier 5 & Tier 8 ids and round-robins Tier 10 up to five", () => {
    const now = 6_400_000_000;
    const state = createInitialState(now);
    const tier5 = idsInTier(5);
    const tier8 = idsInTier(8);
    const tier10 = idsInTier(10);
    expect(tier5.length).toBeGreaterThanOrEqual(5);
    expect(tier8).toHaveLength(5);
    expect(tier10).toHaveLength(3);

    expect(pickMixedQuizNodeIds(state, 5, 5, now)).toEqual(tier5.slice(0, 5));
    expect(pickMixedQuizNodeIds(state, 5, 8, now)).toEqual(tier8);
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

function feedShape(state: DeltaMuState, now: number) {
  return buildTaskFeed(state, now).map((task) => ({
    id: task.id,
    title: task.title,
    href: task.href,
    badge: task.badge,
    estMinutes: task.estMinutes,
    xpReward: task.xpReward,
    priorityScore: task.priorityScore,
  }));
}

function openSlip(nodeId: string, now: number, repaired?: number) {
  return {
    patternId: `${nodeId}-slip`,
    nodeId,
    diagnosis: "A step slipped.",
    count: 2,
    lastSeenAt: now,
    ...(repaired ? { repaired } : {}),
  };
}

describe("summarizeDailyQueue", () => {
  it("summarizes every field from the adaptive feed on a fresh desk", () => {
    const now = 2_000;
    const state = createInitialState(1_000);
    const feed = buildTaskFeed(state, now);
    const summary = summarizeDailyQueue(state, now);

    expect(summary.queueMinutes).toBe(feed.reduce((sum, task) => sum + task.estMinutes, 0));
    expect(summary.queueXp).toBe(feed.reduce((sum, task) => sum + task.xpReward, 0));
    expect(summary.taskCount).toBe(feed.length);
    expect(summary.dueReviewCount).toBe(0);
    expect(summary.openSlipCount).toBe(0);
    expect(summary.todayXp).toBe(0);
    expect(summary.dailyGoalXp).toBe(50);
    expect(summary.xpProgressPct).toBe(0);
    expect(summary.goalMet).toBe(false);
    expect(summary.focus).toBe("diagnostic");
    expect(summary.sittingMinutes).toBe(0);
    expect(summary.nextCheckpoint).toEqual({ tier: 1, href: "/session/quiz?tier=1" });
    expect(summary.upcomingReviews).toEqual([]);
    expect(formatQueueMinutes(0)).toBe("~0 min");
    expect(formatQueueMinutes(2.4)).toBe("~2 min");
    expect(formatQueueMinutes(Number.NaN)).toBe("~0 min");
    expect(formatQueueMinutes(summary.queueMinutes)).toBe(`~${summary.queueMinutes} min`);
    expect(formatXpGain(0)).toBe("+0 XP");
    expect(formatXpGain(2.6)).toBe("+3 XP");
    expect(formatXpGain(summary.queueXp)).toBe(`+${summary.queueXp} XP`);
  });

  it("picks focus in desk priority order without changing the feed", () => {
    const now = 4_200_000_000;
    const fresh = createInitialState(now);
    fresh.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    fresh.mistakeHistory = [openSlip("place-value", now)];
    const diagnostic = summarizeDailyQueue(fresh, now);
    expect(diagnostic.focus).toBe("diagnostic");
    expect(diagnostic.openSlipCount).toBe(1);
    expect(diagnostic.dueReviewCount).toBe(1);
    expect(feedShape(fresh, now)).toEqual(feedShape({ ...fresh, mistakeHistory: [] }, now));

    const slipsFirst = createInitialState(now);
    slipsFirst.diagnosticCompletedAt = now;
    slipsFirst.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    slipsFirst.mistakeHistory = [openSlip("place-value", now)];
    expect(summarizeDailyQueue(slipsFirst, now).focus).toBe("slip-repair");

    const reviewsFirst = createInitialState(now);
    reviewsFirst.diagnosticCompletedAt = now;
    reviewsFirst.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    expect(summarizeDailyQueue(reviewsFirst, now).focus).toBe("spaced-review");

    const frontier = createInitialState(now);
    frontier.diagnosticCompletedAt = now;
    expect(summarizeDailyQueue(frontier, now).focus).toBe("frontier-lesson");

    const mixed = createInitialState(now);
    mixed.diagnosticCompletedAt = now;
    for (const node of KNOWLEDGE_GRAPH) {
      mixed.mastery[node.id] = masteredRecord(node.id, now, {
        stabilityDays: 60,
        lastReviewedAt: now,
        dueAt: now + 30 * DAY,
      });
    }
    const mixedFeed = buildTaskFeed(mixed, now);
    expect(mixedFeed.some((task) => task.kind === "lesson" || task.kind === "diagnostic")).toBe(false);
    expect(mixedFeed.some((task) => task.kind === "quiz")).toBe(true);
    const mixedSummary = summarizeDailyQueue(mixed, now);
    expect(mixedSummary.focus).toBe("mixed-check");
    expect(mixedSummary.dueReviewCount).toBe(0);
    expect(mixedSummary.upcomingReviews).toHaveLength(3);
    expect(mixedSummary.nextCheckpoint).toBeNull();
  });

  it("excludes fully repaired slips from the open count", () => {
    const now = 7_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    state.mistakeHistory = [
      openSlip("place-value", now, 2),
      openSlip("multi-digit-ops", now, 1),
    ];
    const partial = summarizeDailyQueue(state, now);
    expect(partial.openSlipCount).toBe(1);
    expect(partial.focus).toBe("slip-repair");

    state.mistakeHistory = [openSlip("place-value", now, 2), openSlip("multi-digit-ops", now, 2)];
    const cleared = summarizeDailyQueue(state, now);
    expect(cleared.openSlipCount).toBe(0);
    expect(cleared.focus).toBe("frontier-lesson");
  });

  it("marks the daily goal met only from today's XP", () => {
    const now = new Date("2026-12-03T18:00:00Z").getTime();
    const state = createInitialState(now);
    state.dailyGoalXp = 40;
    state.events = [
      {
        id: "yesterday",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 4000,
        fluency: "fast",
        xpEarned: 100,
        createdAt: now - DAY,
      },
      {
        id: "today",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 4000,
        fluency: "fast",
        xpEarned: 39,
        createdAt: now - 1000,
      },
    ];
    const short = summarizeDailyQueue(state, now);
    expect(short.todayXp).toBe(39);
    expect(short.dailyGoalXp).toBe(40);
    expect(short.xpProgressPct).toBe(98);
    expect(short.goalMet).toBe(false);

    state.events[1] = { ...state.events[1]!, xpEarned: 40 };
    const met = summarizeDailyQueue(state, now);
    expect(met.todayXp).toBe(40);
    expect(met.xpProgressPct).toBe(100);
    expect(met.goalMet).toBe(true);

    state.events[1] = { ...state.events[1]!, xpEarned: 80 };
    const over = summarizeDailyQueue(state, now);
    expect(over.todayXp).toBe(80);
    expect(over.xpProgressPct).toBe(100);
    expect(over.goalMet).toBe(true);
  });

  it("keeps the three soonest future reviews that are not due yet", () => {
    const now = 8_800_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    const future = [
      ["place-value", 1],
      ["multi-digit-ops", 2],
      ["order-of-ops", 3],
      ["factors-multiples", 4],
    ] as const;
    for (const [nodeId, days] of future) {
      state.mastery[nodeId] = masteredRecord(nodeId, now, {
        stabilityDays: 40,
        lastReviewedAt: now,
        dueAt: now + days * DAY,
      });
    }
    state.mastery["integers-negatives"] = masteredRecord("integers-negatives", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["fraction-meaning"] = masteredRecord("fraction-meaning", now, {
      stabilityDays: 1,
      lastReviewedAt: now - 10 * DAY,
      dueAt: now + DAY,
    });
    state.mastery["fraction-add-sub"] = masteredRecord("fraction-add-sub", now, {
      stabilityDays: 40,
      lastReviewedAt: now,
      dueAt: null,
    });

    const summary = summarizeDailyQueue(state, now);
    expect(summary.dueReviewCount).toBe(2);
    expect(summary.sittingMinutes).toBe(6);
    expect(summary.focus).toBe("spaced-review");
    expect(summary.upcomingReviews.map((item) => item.nodeId)).toEqual([
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
    ]);
    expect(summary.upcomingReviews[0]).toEqual({
      nodeId: "place-value",
      title: "Place Value & Expanded Form",
      dueAt: now + DAY,
      href: "/session/place-value?mode=review",
    });
    expect(summary.upcomingReviews.map((item) => item.nodeId)).not.toContain("factors-multiples");
    expect(summary.upcomingReviews.map((item) => item.nodeId)).not.toContain("integers-negatives");
    expect(summary.upcomingReviews.map((item) => item.nodeId)).not.toContain("fraction-meaning");
    expect(summary.upcomingReviews.map((item) => item.nodeId)).not.toContain("fraction-add-sub");
  });

  it("points nextCheckpoint at the first unfinished tier from 1 through 9", () => {
    const now = 9_100_000_000;
    const fresh = createInitialState(now);
    expect(summarizeDailyQueue(fresh, now).nextCheckpoint).toEqual({
      tier: 1,
      href: "/session/quiz?tier=1",
    });

    const tier10Only = createInitialState(now);
    masterTier(tier10Only, 10, now);
    expect(summarizeDailyQueue(tier10Only, now).nextCheckpoint).toEqual({
      tier: 1,
      href: "/session/quiz?tier=1",
    });

    const tier1Done = createInitialState(now);
    masterTier(tier1Done, 1, now);
    expect(summarizeDailyQueue(tier1Done, now).nextCheckpoint).toEqual({
      tier: 2,
      href: "/session/quiz?tier=2",
    });

    const throughCalculus = createInitialState(now);
    for (const tier of CALCULUS_TRACK_TIERS) masterTier(throughCalculus, tier, now);
    expect(summarizeDailyQueue(throughCalculus, now).nextCheckpoint).toBeNull();
  });
});

describe("lapse prerequisite rescue in the task feed", () => {
  it("places rescued prerequisites ahead of fresher mastered nodes and links them for review", () => {
    const now = 20_000_000_000;
    const day = 86_400_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    const fresh = (nodeId: string, overrides: Partial<NodeMastery> = {}): NodeMastery => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 30,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now,
      dueAt: now + 7 * day,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
      ...overrides,
    });
    state.mastery["limits-continuity"] = fresh("limits-continuity");
    state.mastery["rational-radical-expressions"] = fresh("rational-radical-expressions");
    state.mastery["function-composition-inverses"] = fresh("function-composition-inverses");
    state.mastery["quadratic-formula"] = fresh("quadratic-formula", {
      dueAt: now + 14 * day,
    });
    state.mastery["place-value"] = fresh("place-value", {
      stabilityDays: 30,
      lastReviewedAt: now - Math.round(0.2 * day),
      dueAt: now - day,
    });

    const lapse = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "review",
      now,
    });

    const due = getDueReviewNodes(lapse.state, now);
    const dueIds = due.map((item) => item.node.id);
    expect(dueIds.slice(0, 2)).toEqual([
      "rational-radical-expressions",
      "function-composition-inverses",
    ]);
    expect(dueIds.indexOf("place-value")).toBeGreaterThan(1);
    expect(dueIds).not.toContain("quadratic-formula");
    expect(dueIds).not.toContain("limits-continuity");
    expect(due.every((item) => item.needsRepair)).toBe(false);
    const placeIndex = dueIds.indexOf("place-value");
    expect(due[0]!.retrievability).toBeLessThan(due[placeIndex]!.retrievability);
    expect(due[1]!.retrievability).toBeLessThan(due[placeIndex]!.retrievability);

    const reviewLinks = buildTaskFeed(lapse.state, now).filter(
      (task) => task.kind === "review" && task.nodeId,
    );
    expect(reviewLinks.map((task) => task.href)).toEqual([
      "/session/rational-radical-expressions?mode=review",
      "/session/function-composition-inverses?mode=review",
    ]);
  });
});

function quizEvent(
  nodeId: string,
  createdAt: number,
  overrides: Partial<StudyEvent> = {},
): StudyEvent {
  return {
    id: `quiz-${nodeId}-${createdAt}`,
    nodeId,
    kind: "quiz",
    correct: false,
    responseMs: 9000,
    fluency: "slow",
    xpEarned: 0,
    createdAt,
    ...overrides,
  };
}

describe("quiz diagnostic breakdown and repair elevation", () => {
  it("bands each tested topic and sorts repairs ahead of steady and fast", () => {
    const topics = aggregateQuizDiagnostics([
      { nodeId: "place-value", correct: true, responseMs: 4000, fluency: "fast" },
      { nodeId: "order-of-ops", correct: true, responseMs: 12000, fluency: "steady" },
      { nodeId: "multi-digit-ops", correct: false, responseMs: 8000, fluency: "slow" },
      { nodeId: "place-value", correct: true, responseMs: 6000, fluency: "fast" },
      { nodeId: "order-of-ops", correct: true, responseMs: 15000, fluency: "slow" },
    ]);

    expect(topics.map((topic) => topic.nodeId)).toEqual([
      "multi-digit-ops",
      "order-of-ops",
      "place-value",
    ]);
    expect(topics[0]).toMatchObject({
      band: "needs-repair",
      attempts: 1,
      correct: 0,
      avgResponseMs: 8000,
      href: "/session/multi-digit-ops?mode=review",
      title: "Multi-Digit Arithmetic",
      tier: 1,
    });
    expect(topics[1]).toMatchObject({
      band: "steady",
      attempts: 2,
      correct: 2,
      avgResponseMs: 13500,
      href: "/session/order-of-ops",
    });
    expect(topics[2]).toMatchObject({
      band: "fast",
      attempts: 2,
      correct: 2,
      avgResponseMs: 5000,
      href: "/session/place-value",
    });
  });

  it("reconstructs only the latest 30-minute quiz cluster, up to 10 events", () => {
    const now = 30_000_000_000;
    const state = createInitialState(now);
    const oldQuiz = quizEvent("place-value", now - 2 * 60 * 60 * 1000, {
      correct: true,
      fluency: "fast",
      xpEarned: 5,
      responseMs: 1000,
    });
    const cluster = Array.from({ length: 12 }, (_, index) =>
      quizEvent(index % 2 === 0 ? "place-value" : "multi-digit-ops", now - (11 - index) * 60_000, {
        correct: index !== 11,
        fluency: index === 11 ? "slow" : "fast",
        xpEarned: index === 11 ? 0 : 4,
        responseMs: 2000 + index,
      }),
    );
    state.events = [cluster[11]!, ...cluster.slice(0, 11).reverse(), oldQuiz];

    const breakdown = getLatestQuizBreakdown(state);
    expect(breakdown).not.toBeNull();
    expect(breakdown!.completedAt).toBe(now);
    expect(breakdown!.totalQuestions).toBe(10);
    expect(breakdown!.correctCount).toBe(9);
    expect(breakdown!.totalXp).toBe(36);
    expect(breakdown!.topics.some((topic) => topic.band === "needs-repair")).toBe(true);
    expect(breakdown!.topics.map((topic) => topic.nodeId)).not.toContain("order-of-ops");
    expect(getLatestQuizBreakdown(createInitialState(now))).toBeNull();
  });

  it("pins a quiz miss to the front of the queues and clears it after a correct study event", () => {
    const now = 40_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    state.mastery["place-value"] = masteredRecord("place-value", now, {
      stabilityDays: 2,
      lastReviewedAt: now - 4 * DAY,
      dueAt: now - DAY,
    });
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now);
    state.events = [
      quizEvent("multi-digit-ops", now - 1000),
      quizEvent("place-value", now - 2000, { correct: true, fluency: "fast", xpEarned: 5 }),
    ];

    expect(getRecentQuizMissedNodeIds(state)).toEqual(["multi-digit-ops"]);
    const due = getDueReviewNodes(state, now);
    expect(due[0]?.node.id).toBe("multi-digit-ops");
    expect(due[0]?.needsRepair).toBe(true);
    expect(due.map((item) => item.node.id)).toContain("place-value");
    expect(due.find((item) => item.node.id === "place-value")?.needsRepair).toBe(false);

    const feed = buildTaskFeed(state, now);
    expect(feed[0]).toMatchObject({
      badge: "Needs Repair",
      nodeId: "multi-digit-ops",
      href: "/session/multi-digit-ops?mode=review",
    });
    expect(feed[0]!.priorityScore).toBeGreaterThan(feed[1]!.priorityScore);

    const repaired = recordAttempt(state, "multi-digit-ops", {
      correct: true,
      responseMs: 4000,
      kind: "review",
      now: now + 1000,
    });
    expect(getRecentQuizMissedNodeIds(repaired.state)).not.toContain("multi-digit-ops");
    expect(getDueReviewNodes(repaired.state, now + 1000).some((item) => item.needsRepair)).toBe(false);
    expect(buildTaskFeed(repaired.state, now + 1000).some((task) => task.badge === "Needs Repair")).toBe(
      false,
    );
  });

  it("formats explicit FIRe credit only when prerequisites were refreshed", () => {
    expect(formatFireCreditSummary(0)).toBeNull();
    expect(formatFireCreditSummary(-2)).toBeNull();
    expect(formatFireCreditSummary(1)).toBe("Also refreshed 1 prerequisite topic via FIRe");
    expect(formatFireCreditSummary(3)).toBe("Also refreshed 3 prerequisite topics via FIRe");
  });
});
