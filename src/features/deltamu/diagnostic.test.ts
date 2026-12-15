import { describe, expect, it } from "vitest";
import {
  advanceDiagnostic,
  applyDiagnosticToState,
  createDiagnosticSession,
  pickNextDiagnosticNodeId,
  summarizePlacement,
} from "./diagnostic";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";

describe("DeltaMu Adaptive Diagnostic", () => {
  it("steps up on fast answers and down on skips/misses", () => {
    let eng = createDiagnosticSession();
    expect(eng.currentTier).toBe(3);
    const first = pickNextDiagnosticNodeId(eng);
    expect(first).toBeTruthy();

    eng = advanceDiagnostic(eng, first!, { correct: true, responseMs: 5000 });
    expect(eng.currentTier).toBe(4);

    const second = pickNextDiagnosticNodeId(eng);
    eng = advanceDiagnostic(eng, second!, {
      correct: false,
      skipped: true,
      responseMs: 4000,
    });
    expect(eng.currentTier).toBe(3);
  });

  it("credits passed nodes + valid ancestors while blocking missed nodes", () => {
    const state = createInitialState(1000);
    const { state: next, result } = applyDiagnosticToState(
      state,
      [
        { nodeId: "percent-basics", tier: 3, outcome: "correct-fast", responseMs: 8000 },
        { nodeId: "algebra-expressions", tier: 4, outcome: "skipped", responseMs: 3000 },
      ],
      5000,
    );

    expect(next.diagnosticCompletedAt).toBe(5000);
    expect(result.masteredNodeIds).toContain("percent-basics");
    expect(result.masteredNodeIds).toContain("place-value");
    expect(result.masteredNodeIds).not.toContain("algebra-expressions");
    expect(result.frontierNodeIds.length).toBeGreaterThan(0);
  });

  it("climbs from the middle into Algebra II, calculus, and linear algebra", () => {
    let eng = createDiagnosticSession();
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) {
      const id = pickNextDiagnosticNodeId(eng);
      expect(id).toBeTruthy();
      seen.push(id!);
      eng = advanceDiagnostic(eng, id!, { correct: true, responseMs: 1500 });
    }
    expect(seen).toContain("quadratic-formula");
    expect(seen).toContain("unit-circle-radians");
    expect(seen).toContain("derivatives-power-chain");
    expect(eng.currentTier).toBe(10);
    expect(pickNextDiagnosticNodeId(eng)).toBe("determinants-inverses");
  });

  it("credits a calculus pass down through earlier tiers and stops above that pass", () => {
    const state = createInitialState(1000);
    const { result } = applyDiagnosticToState(
      state,
      [{ nodeId: "limits-continuity", tier: 9, outcome: "correct-fast", responseMs: 5000 }],
      9000,
    );
    expect(result.masteredNodeIds).toContain("limits-continuity");
    expect(result.masteredNodeIds).toContain("rational-radical-expressions");
    expect(result.masteredNodeIds).toContain("place-value");
    expect(result.masteredNodeIds).not.toContain("eigenvalues-transformations");
  });

  it("summarizes a calculus limits-continuity fast pass by tier", () => {
    const { result } = applyDiagnosticToState(
      createInitialState(1000),
      [{ nodeId: "limits-continuity", tier: 9, outcome: "correct-fast", responseMs: 5000 }],
      9000,
    );
    const summary = summarizePlacement(result);

    expect(summary.tiers).toHaveLength(10);
    expect(summary.answeredCount).toBe(1);
    expect(summary.correctCount).toBe(1);
    expect(summary.maxQuestions).toBe(10);

    const tier1 = summary.tiers.find((row) => row.tier === 1);
    expect(tier1).toBeTruthy();
    expect(tier1!.creditedCount).toBe(tier1!.totalCount);
    expect(tier1!.label).toBe("Foundations");
    expect(result.masteredNodeIds).toContain("place-value");
    expect(getNode("place-value")?.tier).toBe(1);
    expect(
      result.masteredNodeIds.filter((id) => getNode(id)?.tier === 1),
    ).toHaveLength(tier1!.creditedCount);

    const tier10 = summary.tiers.find((row) => row.tier === 10);
    expect(tier10?.creditedCount).toBe(0);
    expect(summary.creditedCount).toBe(
      summary.tiers.reduce((sum, row) => sum + row.creditedCount, 0),
    );

    expect(summary.frontier.length).toBeGreaterThan(0);
    for (const item of summary.frontier) {
      const node = getNode(item.id);
      expect(node).toBeTruthy();
      expect(item).toEqual({ id: node!.id, title: node!.title, tier: node!.tier });
    }
    const tiers = summary.frontier.map((item) => item.tier);
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
  });

  it("summarizes six early Tier-1 skips with nothing credited", () => {
    let eng = createDiagnosticSession();
    for (let i = 0; i < 6; i += 1) {
      const id = pickNextDiagnosticNodeId(eng);
      expect(id).toBeTruthy();
      eng = advanceDiagnostic(eng, id!, {
        correct: false,
        skipped: true,
        responseMs: 2000,
      });
    }
    expect(eng.done).toBe(true);
    expect(eng.records).toHaveLength(6);
    expect(eng.records.slice(-2).every((record) => record.tier === 1 && record.outcome === "skipped")).toBe(
      true,
    );

    const { result } = applyDiagnosticToState(createInitialState(1000), eng.records, 8000);
    const summary = summarizePlacement(result);

    expect(summary.answeredCount).toBe(6);
    expect(summary.correctCount).toBe(0);
    expect(summary.creditedCount).toBe(0);
    expect(summary.tiers).toHaveLength(10);
    expect(summary.tiers.every((row) => row.creditedCount === 0)).toBe(true);
    expect(summary.frontier.length).toBeGreaterThan(0);
    expect(summary.frontier.every((item) => item.tier === 1)).toBe(true);
    expect(summary.frontier.map((item) => item.id)).toContain("place-value");
    for (const item of summary.frontier) {
      expect(item).toEqual({
        id: item.id,
        title: getNode(item.id)?.title,
        tier: 1,
      });
    }
  });

  it("awards +25 diagnostic XP once and scales initial stability by speed", () => {
    const fresh = createInitialState(1000);
    const { state: after } = applyDiagnosticToState(
      fresh,
      [
        { nodeId: "place-value", tier: 1, outcome: "correct-slow", responseMs: 60_000 },
        { nodeId: "multi-digit-ops", tier: 1, outcome: "correct-fast", responseMs: 5_000 },
      ],
      9000,
    );
    expect(after.lifetimeXp).toBe(25);
    expect(after.events[0]).toMatchObject({ kind: "diagnostic", xpEarned: 25 });
    expect(after.mastery["place-value"]?.stabilityDays).toBe(3);
    expect(after.mastery["multi-digit-ops"]?.stabilityDays).toBe(7);

    // Retaking diagnostic does not double-award the +25 XP
    const { state: retake } = applyDiagnosticToState(after, [], 15_000);
    expect(retake.lifetimeXp).toBe(25);
  });
});
