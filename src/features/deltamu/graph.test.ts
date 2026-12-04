import { describe, expect, it } from "vitest";
import {
  getAncestors,
  getFrontierNodes,
  getNodeStatus,
  isNodeUnlocked,
  KNOWLEDGE_GRAPH,
  validateGraph,
} from "./graph";
import type { NodeMastery } from "./types";

function mastered(nodeId: string): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 3,
    reps: 4,
    lapses: 0,
    lastReviewedAt: 1000,
    dueAt: 5000,
    avgResponseMs: 12000,
    updatedAt: 1000,
  };
}

describe("DeltaMu Knowledge Graph", () => {
  it("contains 32 unique nodes and passes strict DAG validation", () => {
    expect(KNOWLEDGE_GRAPH.length).toBe(32);
    const check = validateGraph();
    expect(check.errors).toEqual([]);
    expect(check.ok).toBe(true);
  });

  it("gates downstream nodes behind prerequisites", () => {
    const empty: Record<string, NodeMastery> = {};
    expect(isNodeUnlocked("place-value", empty)).toBe(true);
    expect(isNodeUnlocked("multi-digit-ops", empty)).toBe(false);
    expect(getNodeStatus("multi-digit-ops", empty)).toBe("locked");

    const withPlace = { "place-value": mastered("place-value") };
    expect(isNodeUnlocked("multi-digit-ops", withPlace)).toBe(true);
    expect(isNodeUnlocked("integers-negatives", withPlace)).toBe(true);
    expect(getFrontierNodes(withPlace).map((n) => n.id)).toEqual([
      "multi-digit-ops",
      "integers-negatives",
    ]);
  });

  it("computes ancestor hop depths accurately", () => {
    const ancs = getAncestors("order-of-ops");
    const map = new Map(ancs.map((a) => [a.nodeId, a.depth]));
    expect(map.get("multi-digit-ops")).toBe(1);
    expect(map.get("place-value")).toBe(2);
  });
});
