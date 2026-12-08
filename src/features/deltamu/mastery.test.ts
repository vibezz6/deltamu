import { describe, expect, it } from "vitest";
import {
  createInitialState,
  MASTERY_THRESHOLD,
  recordAttempt,
  retrievability,
} from "./mastery";
import { getDueReviewNodes } from "./taskFeed";
import type { NodeMastery } from "./types";

describe("DeltaMu FSRS + Fluency + FIRe Mastery", () => {
  it("masters a concept faster on fast accurate answers and drops on misses", () => {
    let state = createInitialState(1000);
    // 4 fast correct answers (target for place-value is 18s -> <=18000ms is fast = +25 each)
    for (let i = 0; i < 3; i++) {
      const res = recordAttempt(state, "place-value", {
        correct: true,
        responseMs: 9000,
        kind: "lesson",
        now: 1000 + i * 10_000,
      });
      state = res.state;
      expect(res.newlyMastered).toBe(false);
    }

    // 1 miss drops by 15
    const miss = recordAttempt(state, "place-value", {
      correct: false,
      responseMs: 12000,
      kind: "lesson",
      now: 40_000,
    });
    state = miss.state;
    expect(miss.updatedNode.masteryScore).toBe(60);

    // 2 more fast answers reach 100 and trigger mastery
    state = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 50_000,
    }).state;
    const fin = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 60_000,
    });
    expect(fin.newlyMastered).toBe(true);
    expect(fin.updatedNode.masteryScore).toBe(MASTERY_THRESHOLD);
    expect(fin.updatedNode.status).toBe("mastered");
  });

  it("applies FIRe implicit repetition credit to mastered ancestors", () => {
    let state = createInitialState(1000);
    const now = 10_000_000;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 5,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 3 * 86400_000,
      dueAt: now + 2 * 86400_000,
      avgResponseMs: 10000,
      updatedAt: now - 3 * 86400_000,
    };

    // Mastering multi-digit-ops (child of place-value) credits place-value via FIRe
    for (let i = 0; i < 4; i++) {
      const out = recordAttempt(state, "multi-digit-ops", {
        correct: true,
        responseMs: 10000,
        kind: "lesson",
        now: now + i * 5000,
      });
      state = out.state;
      if (i === 3) {
        expect(out.newlyMastered).toBe(true);
        expect(out.fireCreditedNodeIds).toContain("place-value");
      }
    }

    expect(state.mastery["place-value"]!.stabilityDays).toBeGreaterThan(5);
  });

  it("decays retrievability over elapsed days", () => {
    const now = 100_000_000;
    const r = retrievability(
      {
        nodeId: "place-value",
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 4,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 4 * 86400_000,
        dueAt: now,
        avgResponseMs: 10000,
        updatedAt: now,
      },
      now,
    );
    expect(r).toBeCloseTo(Math.exp(-1), 2);
  });

  it("awards 0 XP on wrong answers and prevents re-mastery XP farming", () => {
    let state = createInitialState(1000);
    for (let i = 0; i < 4; i++) {
      const res = recordAttempt(state, "place-value", {
        correct: true,
        responseMs: 8000,
        kind: "lesson",
        now: 1000 + i * 5000,
      });
      state = res.state;
      if (i === 3) {
        expect(res.xpEarned).toBe(20); // 4 base + 1 fast + 15 first-mastery bonus
        expect(res.updatedNode.everMastered).toBe(true);
      }
    }

    // Wrong answer awards 0 XP and drops mastered score from 100 to 80
    const miss = recordAttempt(state, "place-value", {
      correct: false,
      responseMs: 5000,
      kind: "review",
      now: 50_000,
    });
    expect(miss.xpEarned).toBe(0);
    expect(miss.updatedNode.masteryScore).toBe(80);
    expect(miss.updatedNode.everMastered).toBe(true);

    // Re-reaching 100 does NOT re-award the +15 first-mastery bonus
    const remastered = recordAttempt(miss.state, "place-value", {
      correct: true,
      responseMs: 6000,
      kind: "review",
      now: 60_000,
    });
    expect(remastered.newlyMastered).toBe(true);
    expect(remastered.xpEarned).toBe(7); // 6 review + 1 fast, no +15 bonus
  });

  it("keeps unassisted learning deltas, XP bands, and review stability", () => {
    const fast = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    });
    expect(fast.updatedNode.masteryScore).toBe(25);
    expect(fast.xpEarned).toBe(5);
    expect(fast.newlyMastered).toBe(false);

    const steady = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 20_000,
      kind: "lesson",
      now: 2000,
    });
    expect(steady.updatedNode.masteryScore).toBe(20);
    expect(steady.xpEarned).toBe(4);

    const slow = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 40_000,
      kind: "lesson",
      now: 2000,
    });
    expect(slow.updatedNode.masteryScore).toBe(15);
    expect(slow.xpEarned).toBe(4);

    const now = 5_000_000;
    const mastered = createInitialState(now);
    mastered.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 5,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 86_400_000,
      dueAt: now,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    };

    const reviewFast = recordAttempt(mastered, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "review",
      now,
    });
    expect(reviewFast.xpEarned).toBe(7);
    expect(reviewFast.updatedNode.stabilityDays).toBe(12);
    expect(reviewFast.newlyMastered).toBe(false);

    const reviewSteady = recordAttempt(mastered, "place-value", {
      correct: true,
      responseMs: 20_000,
      kind: "review",
      now,
    });
    expect(reviewSteady.xpEarned).toBe(6);
    expect(reviewSteady.updatedNode.stabilityDays).toBe(9);

    const reviewSlow = recordAttempt(mastered, "place-value", {
      correct: true,
      responseMs: 40_000,
      kind: "review",
      now,
    });
    expect(reviewSlow.xpEarned).toBe(6);
    expect(reviewSlow.updatedNode.stabilityDays).toBe(6.75);
  });

  it("caps assisted learning at 99 and masters only on a later unassisted solve", () => {
    let state = createInitialState(1000);
    let last = recordAttempt(state, "place-value", {
      correct: true,
      assisted: true,
      responseMs: 1000,
      kind: "lesson",
      now: 2000,
    });
    expect(last.updatedNode.masteryScore).toBe(10);
    expect(last.updatedNode.stabilityDays).toBe(1);
    expect(last.updatedNode.lastReviewedAt).toBe(2000);
    expect(last.updatedNode.avgResponseMs).toBe(1000);
    expect(last.newlyMastered).toBe(false);
    expect(last.xpEarned).toBe(2);
    expect(last.fireCreditedNodeIds).toEqual([]);
    expect(last.updatedNode.everMastered).toBe(false);

    const slowReview = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      assisted: true,
      responseMs: 80_000,
      kind: "review",
      now: 3000,
    });
    expect(slowReview.xpEarned).toBe(2);
    expect(slowReview.updatedNode.masteryScore).toBe(10);

    for (let i = 0; i < 11; i++) {
      last = recordAttempt(state, "place-value", {
        correct: true,
        assisted: true,
        responseMs: 1000,
        kind: "lesson",
        now: 4000 + i * 1000,
      });
      state = last.state;
      expect(last.newlyMastered).toBe(false);
      expect(last.xpEarned).toBe(2);
      expect(last.updatedNode.status).toBe("learning");
      expect(last.updatedNode.stabilityDays).toBe(1);
      expect(last.fireCreditedNodeIds).toEqual([]);
      if (i < 9) {
        expect(last.updatedNode.masteryScore).toBe((i + 1) * 10);
      } else {
        expect(last.updatedNode.masteryScore).toBe(99);
      }
    }

    const nearCap = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      assisted: true,
      responseMs: 8000,
      kind: "lesson",
      now: 9000,
    });
    const atNinety = nearCap.state;
    atNinety.mastery["place-value"] = {
      ...nearCap.updatedNode,
      masteryScore: 90,
    };
    const capped = recordAttempt(atNinety, "place-value", {
      correct: true,
      assisted: true,
      responseMs: 8000,
      kind: "lesson",
      now: 10_000,
    });
    expect(capped.updatedNode.masteryScore).toBe(99);
    expect(capped.updatedNode.stabilityDays).toBe(1);
    expect(capped.newlyMastered).toBe(false);
    expect(capped.xpEarned).toBe(2);

    const mastered = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 20_000,
    });
    expect(mastered.newlyMastered).toBe(true);
    expect(mastered.updatedNode.masteryScore).toBe(MASTERY_THRESHOLD);
    expect(mastered.updatedNode.status).toBe("mastered");
    expect(mastered.updatedNode.stabilityDays).toBe(3);
    expect(mastered.xpEarned).toBe(20);
    expect(mastered.updatedNode.everMastered).toBe(true);
  });

  it("freezes a mastered review and skips FIRe when the solve was assisted", () => {
    const now = 10_000_000;
    const reviewed = now - 2 * 86_400_000;
    const due = now + 5 * 86_400_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 5,
      reps: 4,
      lapses: 0,
      lastReviewedAt: reviewed,
      dueAt: due,
      avgResponseMs: 3000,
      updatedAt: reviewed,
      everMastered: true,
    };
    state.mastery["multi-digit-ops"] = {
      nodeId: "multi-digit-ops",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 8,
      reps: 6,
      lapses: 1,
      lastReviewedAt: reviewed,
      dueAt: due,
      avgResponseMs: 4200,
      updatedAt: reviewed,
      everMastered: true,
    };

    const assisted = recordAttempt(state, "multi-digit-ops", {
      correct: true,
      assisted: true,
      responseMs: 1000,
      kind: "review",
      now,
    });
    expect(assisted.xpEarned).toBe(2);
    expect(assisted.newlyMastered).toBe(false);
    expect(assisted.fireCreditedNodeIds).toEqual([]);
    expect(assisted.updatedNode.masteryScore).toBe(100);
    expect(assisted.updatedNode.status).toBe("mastered");
    expect(assisted.updatedNode.stabilityDays).toBe(8);
    expect(assisted.updatedNode.dueAt).toBe(due);
    expect(assisted.updatedNode.lastReviewedAt).toBe(reviewed);
    expect(assisted.updatedNode.avgResponseMs).toBe(4200);
    expect(assisted.state.mastery["place-value"]!.stabilityDays).toBe(5);
    expect(assisted.state.mastery["place-value"]!.dueAt).toBe(due);
    expect(assisted.state.mastery["place-value"]!.lastReviewedAt).toBe(reviewed);
    expect(assisted.state.mastery["place-value"]!.avgResponseMs).toBe(3000);

    const plain = recordAttempt(state, "multi-digit-ops", {
      correct: true,
      responseMs: 1000,
      kind: "review",
      now,
    });
    expect(plain.xpEarned).toBe(7);
    expect(plain.updatedNode.stabilityDays).toBe(19.2);
    expect(plain.updatedNode.dueAt).not.toBe(due);
    expect(plain.updatedNode.lastReviewedAt).toBe(now);
    expect(plain.fireCreditedNodeIds).toContain("place-value");
    expect(plain.state.mastery["place-value"]!.stabilityDays).toBeGreaterThan(5);
  });

  it("applies the full wrong-answer penalty whether or not the attempt was assisted", () => {
    const learning = createInitialState(1000);
    learning.mastery["place-value"] = {
      nodeId: "place-value",
      status: "learning",
      masteryScore: 40,
      stabilityDays: 1,
      reps: 2,
      lapses: 0,
      lastReviewedAt: 1000,
      dueAt: 1000,
      avgResponseMs: 9000,
      updatedAt: 1000,
    };
    const assistedMiss = recordAttempt(learning, "place-value", {
      correct: false,
      assisted: true,
      responseMs: 12_000,
      kind: "lesson",
      now: 50_000,
    });
    const plainMiss = recordAttempt(learning, "place-value", {
      correct: false,
      responseMs: 12_000,
      kind: "lesson",
      now: 50_000,
    });
    expect(assistedMiss.updatedNode).toEqual(plainMiss.updatedNode);
    expect(assistedMiss.xpEarned).toBe(0);
    expect(assistedMiss.updatedNode.masteryScore).toBe(25);
    expect(assistedMiss.updatedNode.lapses).toBe(1);
    expect(assistedMiss.updatedNode.stabilityDays).toBe(1);
    expect(assistedMiss.fireCreditedNodeIds).toEqual([]);

    const now = 80_000;
    const mastered = createInitialState(now);
    mastered.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 8,
      reps: 5,
      lapses: 0,
      lastReviewedAt: now - 86_400_000,
      dueAt: now + 86_400_000,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    };
    const assistedLapse = recordAttempt(mastered, "place-value", {
      correct: false,
      assisted: true,
      responseMs: 5000,
      kind: "review",
      now,
    });
    const plainLapse = recordAttempt(mastered, "place-value", {
      correct: false,
      responseMs: 5000,
      kind: "review",
      now,
    });
    expect(assistedLapse.updatedNode).toEqual(plainLapse.updatedNode);
    expect(assistedLapse.xpEarned).toBe(0);
    expect(assistedLapse.updatedNode.masteryScore).toBe(80);
    expect(assistedLapse.updatedNode.stabilityDays).toBe(1);
    expect(assistedLapse.updatedNode.status).toBe("learning");
    expect(assistedLapse.updatedNode.everMastered).toBe(true);
    expect(assistedLapse.fireCreditedNodeIds).toEqual([]);
  });
});

const RESCUE_DAY = 86_400_000;
const LIMIT_PARENTS = ["rational-radical-expressions", "function-composition-inverses"] as const;

function masteredAt(
  nodeId: string,
  now: number,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 30,
    reps: 4,
    lapses: 2,
    lastReviewedAt: now,
    dueAt: now + 7 * RESCUE_DAY,
    avgResponseMs: 4000,
    updatedAt: now - RESCUE_DAY,
    everMastered: true,
    ...overrides,
  };
}

describe("downward FIRe prerequisite rescue", () => {
  it("pulls both fresh parents due on an unassisted limits lapse without dropping mastery", () => {
    const now = 20_000_000_000;
    const state = createInitialState(now);
    for (const id of ["limits-continuity", ...LIMIT_PARENTS]) {
      state.mastery[id] = masteredAt(id, now);
    }

    const lapse = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "review",
      now,
    });

    expect(lapse.rescuedNodeIds).toEqual([...LIMIT_PARENTS]);
    expect(lapse.state.updatedAt).toBe(now);
    expect(lapse.updatedNode.status).toBe("learning");
    expect(lapse.updatedNode.masteryScore).toBe(80);
    expect(lapse.fireCreditedNodeIds).toEqual([]);

    for (const id of LIMIT_PARENTS) {
      const rec = lapse.state.mastery[id]!;
      const before = state.mastery[id]!;
      expect(rec.status).toBe("mastered");
      expect(rec.masteryScore).toBe(100);
      expect(rec.lapses).toBe(before.lapses);
      expect(rec.reps).toBe(before.reps);
      expect(rec.everMastered).toBe(true);
      expect(rec.avgResponseMs).toBe(before.avgResponseMs);
      expect(rec.stabilityDays).toBe(1);
      expect(rec.lastReviewedAt).toBe(now - 2 * RESCUE_DAY);
      expect(rec.dueAt).toBeLessThanOrEqual(now);
      expect(rec.updatedAt).toBe(now);
      expect(retrievability(rec, now)).toBeLessThan(0.78);
    }
  });

  it("does not touch parents on an assisted miss", () => {
    const now = 21_000_000_000;
    const state = createInitialState(now);
    for (const id of ["limits-continuity", ...LIMIT_PARENTS]) {
      state.mastery[id] = masteredAt(id, now);
    }

    const assisted = recordAttempt(state, "limits-continuity", {
      correct: false,
      assisted: true,
      responseMs: 20_000,
      kind: "review",
      now,
    });

    expect(assisted.rescuedNodeIds).toEqual([]);
    expect(assisted.updatedNode.status).toBe("learning");
    expect(assisted.updatedNode.masteryScore).toBe(80);
    for (const id of LIMIT_PARENTS) {
      expect(assisted.state.mastery[id]).toBe(state.mastery[id]);
    }
  });

  it("leaves an already-due parent unchanged", () => {
    const now = 22_000_000_000;
    const state = createInitialState(now);
    state.mastery["limits-continuity"] = masteredAt("limits-continuity", now);
    state.mastery["rational-radical-expressions"] = masteredAt("rational-radical-expressions", now, {
      lastReviewedAt: now,
      stabilityDays: 30,
      dueAt: now,
    });
    state.mastery["function-composition-inverses"] = masteredAt(
      "function-composition-inverses",
      now,
      {
        stabilityDays: 1,
        lastReviewedAt: now - 3 * RESCUE_DAY,
        dueAt: now + 7 * RESCUE_DAY,
      },
    );
    expect(retrievability(state.mastery["rational-radical-expressions"], now)).toBeGreaterThanOrEqual(
      0.78,
    );
    expect(retrievability(state.mastery["function-composition-inverses"], now)).toBeLessThan(0.78);

    const lapse = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "review",
      now,
    });

    expect(lapse.rescuedNodeIds).toEqual([]);
    expect(lapse.state.mastery["rational-radical-expressions"]).toBe(
      state.mastery["rational-radical-expressions"],
    );
    expect(lapse.state.mastery["function-composition-inverses"]).toBe(
      state.mastery["function-composition-inverses"],
    );
  });

  it("returns no rescued nodes for a root unassisted miss", () => {
    const now = 23_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = masteredAt("place-value", now);

    const lapse = recordAttempt(state, "place-value", {
      correct: false,
      responseMs: 8_000,
      kind: "review",
      now,
    });

    expect(lapse.rescuedNodeIds).toEqual([]);
    expect(lapse.updatedNode.status).toBe("learning");
    expect(lapse.updatedNode.masteryScore).toBe(80);
  });

  it("schedules the parents again after a fast remaster and a second unassisted miss", () => {
    const now = 24_000_000_000;
    const state = createInitialState(now);
    for (const id of ["limits-continuity", ...LIMIT_PARENTS]) {
      state.mastery[id] = masteredAt(id, now);
    }

    const first = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "review",
      now,
    });
    expect(first.rescuedNodeIds).toEqual([...LIMIT_PARENTS]);

    const now2 = now + 60_000;
    const remastered = recordAttempt(first.state, "limits-continuity", {
      correct: true,
      responseMs: 8_000,
      kind: "lesson",
      now: now2,
    });
    expect(remastered.newlyMastered).toBe(true);
    expect(remastered.rescuedNodeIds).toEqual([]);
    expect(remastered.updatedNode.status).toBe("mastered");
    for (const id of LIMIT_PARENTS) {
      const parent = remastered.state.mastery[id]!;
      expect(parent.status).toBe("mastered");
      expect(parent.dueAt).toBeGreaterThan(now2);
      expect(retrievability(parent, now2)).toBeGreaterThanOrEqual(0.78);
    }

    const now3 = now2 + 60_000;
    const second = recordAttempt(remastered.state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "review",
      now: now3,
    });
    expect(second.rescuedNodeIds).toEqual([...LIMIT_PARENTS]);
    expect(second.updatedNode.status).toBe("learning");
    expect(second.updatedNode.masteryScore).toBe(80);
    for (const id of LIMIT_PARENTS) {
      const parent = second.state.mastery[id]!;
      const before = state.mastery[id]!;
      expect(parent.status).toBe("mastered");
      expect(parent.masteryScore).toBe(100);
      expect(parent.lapses).toBe(before.lapses);
      expect(parent.reps).toBe(before.reps);
      expect(parent.stabilityDays).toBe(1);
      expect(parent.lastReviewedAt).toBe(now3 - 2 * RESCUE_DAY);
      expect(parent.dueAt).toBe(now3);
      expect(parent.updatedAt).toBe(now3);
      expect(retrievability(parent, now3)).toBeLessThan(0.78);
    }
  });
});

describe("timed quiz miss scheduling", () => {
  it("keeps a mastered quiz miss mastered, due now, and rescues fresh parents", () => {
    const now = 25_000_000_000;
    const state = createInitialState(now);
    for (const id of ["limits-continuity", ...LIMIT_PARENTS]) {
      state.mastery[id] = masteredAt(id, now);
    }

    const quiz = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 20_000,
      kind: "quiz",
      now,
    });

    expect(quiz.updatedNode.status).toBe("mastered");
    expect(quiz.updatedNode.masteryScore).toBe(MASTERY_THRESHOLD);
    expect(quiz.updatedNode.stabilityDays).toBe(1);
    expect(quiz.updatedNode.lapses).toBe(state.mastery["limits-continuity"]!.lapses + 1);
    expect(quiz.updatedNode.dueAt).toBe(now);
    expect(quiz.updatedNode.lastReviewedAt).toBe(now - 2 * RESCUE_DAY);
    expect(quiz.updatedNode.everMastered).toBe(true);
    expect(retrievability(quiz.updatedNode, now)).toBeLessThan(0.78);
    expect(quiz.newlyMastered).toBe(false);
    expect(quiz.fireCreditedNodeIds).toEqual([]);
    expect(quiz.rescuedNodeIds).toEqual([...LIMIT_PARENTS]);

    const dueIds = getDueReviewNodes(quiz.state, now).map((item) => item.node.id);
    expect(dueIds).toEqual(expect.arrayContaining(["limits-continuity", ...LIMIT_PARENTS]));

    for (const id of LIMIT_PARENTS) {
      const rec = quiz.state.mastery[id]!;
      const before = state.mastery[id]!;
      expect(rec.status).toBe("mastered");
      expect(rec.masteryScore).toBe(100);
      expect(rec.lapses).toBe(before.lapses);
      expect(rec.reps).toBe(before.reps);
      expect(rec.stabilityDays).toBe(1);
      expect(rec.lastReviewedAt).toBe(now - 2 * RESCUE_DAY);
      expect(rec.dueAt).toBe(now);
      expect(retrievability(rec, now)).toBeLessThan(0.78);
    }
  });

  it("leaves lesson and review mastered misses on the lapse path", () => {
    const now = 26_000_000_000;
    const state = createInitialState(now);
    for (const id of ["limits-continuity", ...LIMIT_PARENTS]) {
      state.mastery[id] = masteredAt(id, now);
    }

    for (const kind of ["lesson", "review"] as const) {
      const lapse = recordAttempt(state, "limits-continuity", {
        correct: false,
        responseMs: 20_000,
        kind,
        now,
      });
      expect(lapse.updatedNode.status).toBe("learning");
      expect(lapse.updatedNode.masteryScore).toBe(80);
      expect(lapse.updatedNode.stabilityDays).toBe(1);
      expect(lapse.updatedNode.lapses).toBe(state.mastery["limits-continuity"]!.lapses + 1);
      expect(lapse.updatedNode.lastReviewedAt).toBe(now);
      expect(lapse.updatedNode.dueAt).toBe(now + RESCUE_DAY);
      expect(lapse.rescuedNodeIds).toEqual([...LIMIT_PARENTS]);
      expect(getDueReviewNodes(lapse.state, now).map((item) => item.node.id)).not.toContain(
        "limits-continuity",
      );
    }
  });

  it("leaves an unmastered quiz miss on the learning drop", () => {
    const now = 27_000_000_000;
    const state = createInitialState(now);
    state.mastery["limits-continuity"] = {
      ...masteredAt("limits-continuity", now),
      status: "learning",
      masteryScore: 40,
      everMastered: false,
    };
    for (const id of LIMIT_PARENTS) {
      state.mastery[id] = masteredAt(id, now);
    }

    const quiz = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 12_000,
      kind: "quiz",
      now,
    });
    const lesson = recordAttempt(state, "limits-continuity", {
      correct: false,
      responseMs: 12_000,
      kind: "lesson",
      now,
    });

    expect(quiz.updatedNode).toEqual(lesson.updatedNode);
    expect(quiz.updatedNode.status).toBe("learning");
    expect(quiz.updatedNode.masteryScore).toBe(25);
    expect(quiz.updatedNode.lastReviewedAt).toBe(now);
    expect(quiz.updatedNode.dueAt).toBe(now + RESCUE_DAY);
    expect(quiz.rescuedNodeIds).toEqual([]);
    expect(lesson.rescuedNodeIds).toEqual([]);
    for (const id of LIMIT_PARENTS) {
      expect(quiz.state.mastery[id]).toBe(state.mastery[id]);
    }
    expect(getDueReviewNodes(quiz.state, now).map((item) => item.node.id)).not.toContain(
      "limits-continuity",
    );
  });
});
