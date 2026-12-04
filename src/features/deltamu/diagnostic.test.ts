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
});
