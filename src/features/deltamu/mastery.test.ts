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
});
