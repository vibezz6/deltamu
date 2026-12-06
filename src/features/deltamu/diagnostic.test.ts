import { describe, expect, it } from "vitest";
import {
  advanceDiagnostic,
  applyDiagnosticToState,
  createDiagnosticSession,
  pickNextDiagnosticNodeId,
} from "./diagnostic";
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
});
