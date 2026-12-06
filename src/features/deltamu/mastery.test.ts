import { describe, expect, it } from "vitest";
import {
  createInitialState,
  MASTERY_THRESHOLD,
  recordAttempt,
  retrievability,
} from "./mastery";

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
