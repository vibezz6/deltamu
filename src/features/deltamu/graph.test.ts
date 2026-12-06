import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import {
  getAncestors,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  isNodeUnlocked,
  KNOWLEDGE_GRAPH,
  validateGraph,
} from "./graph";
import type { NodeMastery } from "./types";

const ORIGINAL_NODE_IDS = [
  "place-value",
  "multi-digit-ops",
  "order-of-ops",
  "factors-multiples",
  "integers-negatives",
  "fraction-meaning",
  "fraction-add-sub",
  "fraction-mul-div",
  "decimal-place-ops",
  "fractions-decimals-conv",
  "signed-arithmetic",
  "ratios-rates",
  "proportions",
  "percent-basics",
  "percent-change",
  "word-problem-modeling",
  "exponents-roots",
  "scientific-notation",
  "algebra-expressions",
  "like-terms-distributive",
  "integer-exponents",
  "one-step-equations",
  "two-step-equations",
  "multi-step-equations",
  "linear-inequalities",
  "slope-intercept",
  "linear-systems",
  "perimeter-area",
  "circles",
  "angles-triangles",
  "pythagorean-theorem",
  "stats-probability",
] as const;

const DEPTH_NODE_IDS = [
  "factoring-quadratics",
  "graphing-lines",
  "graphing-systems",
  "distance-midpoint",
  "parallel-transversals",
  "similar-triangles",
  "surface-area-volume",
  "right-triangle-trig",
] as const;

function expectCleanMath(text: string) {
  for (const part of splitMath(text)) {
    if (part.kind === "text") {
      expect(part.value, text).not.toContain("$");
      continue;
    }
    const html = katex.renderToString(part.latex, { throwOnError: false, displayMode: part.display });
    expect(html, `${text} :: ${part.latex}`).not.toContain("katex-error");
  }
}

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
  it("keeps the original 32 node ids and adds eight algebra and geometry nodes", () => {
    expect(KNOWLEDGE_GRAPH.length).toBe(40);
    const ids = KNOWLEDGE_GRAPH.map((node) => node.id);
    expect(new Set(ids).size).toBe(40);
    for (const id of ORIGINAL_NODE_IDS) expect(ids).toContain(id);
    for (const id of DEPTH_NODE_IDS) expect(ids).toContain(id);
    const check = validateGraph();
    expect(check.errors).toEqual([]);
    expect(check.ok).toBe(true);
  });

  it("links the new nodes to real prerequisites and gives each a figure", () => {
    expect(getNode("factoring-quadratics")?.prerequisites).toEqual([
      "like-terms-distributive",
      "multi-step-equations",
    ]);
    expect(getNode("graphing-systems")?.prerequisites).toEqual([
      "graphing-lines",
      "linear-systems",
    ]);
    expect(getNode("right-triangle-trig")?.prerequisites).toEqual([
      "pythagorean-theorem",
      "ratios-rates",
    ]);
    const empty: Record<string, NodeMastery> = {};
    expect(isNodeUnlocked("graphing-systems", empty)).toBe(false);
    const ready = {
      "graphing-lines": mastered("graphing-lines"),
      "linear-systems": mastered("linear-systems"),
    };
    expect(isNodeUnlocked("graphing-systems", ready)).toBe(true);

    for (const id of DEPTH_NODE_IDS) {
      const node = getNode(id);
      expect(node?.diagram?.kind).toBeTruthy();
      expect(node?.workedExamples).toHaveLength(2);
      for (const example of node?.workedExamples ?? []) {
        expect(example.diagram?.kind).toBeTruthy();
        expect(example.steps.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("renders every lesson idea, formula, and worked example without KaTeX errors", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      expectCleanMath(node.idea);
      if (node.formula) {
        const html = katex.renderToString(node.formula, { throwOnError: false, displayMode: true });
        expect(html, node.id).not.toContain("katex-error");
      }
      for (const example of node.workedExamples) {
        expectCleanMath(example.prompt);
        for (const step of example.steps) expectCleanMath(step);
      }
    }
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
