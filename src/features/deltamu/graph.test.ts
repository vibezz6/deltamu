import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import {
  DOMAIN_LABELS,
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

const UPPER_NODE_IDS = [
  "polynomial-operations",
  "quadratic-formula",
  "rational-radical-expressions",
  "exponentials-logarithms",
  "complex-numbers",
  "sequences-series",
  "unit-circle-radians",
  "trig-identities-equations",
  "function-composition-inverses",
  "vectors-polar-intro",
  "limits-continuity",
  "derivatives-power-chain",
  "derivative-applications",
  "definite-integrals",
  "matrix-operations",
  "determinants-inverses",
  "eigenvalues-transformations",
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
  it("keeps every existing node id and adds the upper-math vault", () => {
    expect(KNOWLEDGE_GRAPH.length).toBe(63);
    const ids = KNOWLEDGE_GRAPH.map((node) => node.id);
    expect(new Set(ids).size).toBe(63);
    for (const id of ORIGINAL_NODE_IDS) expect(ids).toContain(id);
    for (const id of DEPTH_NODE_IDS) expect(ids).toContain(id);
    for (const id of UPPER_NODE_IDS) expect(ids).toContain(id);
    const check = validateGraph();
    expect(check.errors).toEqual([]);
    expect(check.ok).toBe(true);
  });

  it("places Algebra II through Linear Algebra on distinct branches", () => {
    const placed: Array<[string, number, string]> = [
      ["polynomial-operations", 7, "algebra-2"],
      ["quadratic-formula", 7, "algebra-2"],
      ["rational-radical-expressions", 7, "algebra-2"],
      ["exponentials-logarithms", 7, "algebra-2"],
      ["complex-numbers", 7, "algebra-2"],
      ["sequences-series", 7, "algebra-2"],
      ["unit-circle-radians", 8, "trig-precalc"],
      ["trig-identities-equations", 8, "trig-precalc"],
      ["function-composition-inverses", 8, "trig-precalc"],
      ["vectors-polar-intro", 8, "trig-precalc"],
      ["domain-range-asymptotes", 8, "trig-precalc"],
      ["limits-continuity", 9, "calculus"],
      ["derivatives-power-chain", 9, "calculus"],
      ["product-quotient-rules", 9, "calculus"],
      ["implicit-logarithmic-diff", 9, "calculus"],
      ["lhopital-indeterminate-limits", 9, "calculus"],
      ["derivative-applications", 9, "calculus"],
      ["definite-integrals", 9, "calculus"],
      ["u-substitution-integrals", 9, "calculus"],
      ["related-rates-optimization", 9, "calculus"],
      ["matrix-operations", 10, "matrices-linear-algebra"],
      ["determinants-inverses", 10, "matrices-linear-algebra"],
      ["eigenvalues-transformations", 10, "matrices-linear-algebra"],
    ];
    for (const [id, tier, domain] of placed) {
      const node = getNode(id);
      expect(node?.tier, id).toBe(tier);
      expect(node?.domain, id).toBe(domain);
      expect(node?.workedExamples).toHaveLength(2);
    }
    expect(getNode("polynomial-operations")?.prerequisites).toEqual([
      "factoring-quadratics",
      "integer-exponents",
    ]);
    expect(getNode("quadratic-formula")?.prerequisites).toEqual([
      "factoring-quadratics",
      "exponents-roots",
    ]);
    expect(getNode("rational-radical-expressions")?.prerequisites).toEqual([
      "polynomial-operations",
      "exponents-roots",
    ]);
    expect(getNode("exponentials-logarithms")?.prerequisites).toEqual([
      "integer-exponents",
      "graphing-lines",
    ]);
    expect(getNode("complex-numbers")?.prerequisites).toEqual(["quadratic-formula"]);
    expect(getNode("sequences-series")?.prerequisites).toEqual([
      "exponentials-logarithms",
      "algebra-expressions",
    ]);
    expect(getNode("unit-circle-radians")?.prerequisites).toEqual([
      "right-triangle-trig",
      "circles",
    ]);
    expect(getNode("trig-identities-equations")?.prerequisites).toEqual([
      "unit-circle-radians",
      "two-step-equations",
    ]);
    expect(getNode("function-composition-inverses")?.prerequisites).toEqual([
      "graphing-lines",
      "exponentials-logarithms",
    ]);
    expect(getNode("vectors-polar-intro")?.prerequisites).toEqual([
      "distance-midpoint",
      "right-triangle-trig",
    ]);
    expect(getNode("domain-range-asymptotes")?.prerequisites).toEqual([
      "rational-radical-expressions",
      "function-composition-inverses",
    ]);
    expect(getNode("limits-continuity")?.prerequisites).toEqual([
      "rational-radical-expressions",
      "function-composition-inverses",
      "domain-range-asymptotes",
    ]);
    expect(getNode("derivatives-power-chain")?.prerequisites).toEqual([
      "limits-continuity",
      "polynomial-operations",
    ]);
    expect(getNode("product-quotient-rules")?.prerequisites).toEqual([
      "derivatives-power-chain",
    ]);
    expect(getNode("implicit-logarithmic-diff")?.prerequisites).toEqual([
      "product-quotient-rules",
      "exponentials-logarithms",
    ]);
    expect(getNode("lhopital-indeterminate-limits")?.prerequisites).toEqual([
      "limits-continuity",
      "derivatives-power-chain",
    ]);
    expect(getNode("derivative-applications")?.prerequisites).toEqual([
      "derivatives-power-chain",
      "product-quotient-rules",
      "quadratic-formula",
    ]);
    expect(getNode("definite-integrals")?.prerequisites).toEqual([
      "derivatives-power-chain",
      "sequences-series",
    ]);
    expect(getNode("u-substitution-integrals")?.prerequisites).toEqual([
      "definite-integrals",
    ]);
    expect(getNode("related-rates-optimization")?.prerequisites).toEqual([
      "implicit-logarithmic-diff",
      "derivative-applications",
    ]);
    expect(getNode("matrix-operations")?.prerequisites).toEqual([
      "linear-systems",
      "vectors-polar-intro",
    ]);
    expect(getNode("determinants-inverses")?.prerequisites).toEqual(["matrix-operations"]);
    expect(getNode("eigenvalues-transformations")?.prerequisites).toEqual([
      "determinants-inverses",
      "quadratic-formula",
    ]);
    expect(DOMAIN_LABELS["linear-algebra"]).toBe("Linear Equations & Graphs");
    expect(DOMAIN_LABELS["algebra-2"]).toBe("Algebra II");
    expect(DOMAIN_LABELS["trig-precalc"]).toBe("Trigonometry & Precalculus");
    expect(DOMAIN_LABELS.calculus).toBe("Calculus");
    expect(DOMAIN_LABELS["matrices-linear-algebra"]).toBe("Linear Algebra");
  });

  it("attaches an upper-math figure to the core idea and both worked examples", () => {
    const figures = [
      ["quadratic-formula", "parabola"],
      ["unit-circle-radians", "unit-circle"],
      ["trig-identities-equations", "unit-circle"],
      ["vectors-polar-intro", "vector"],
      ["derivative-applications", "parabola"],
      ["definite-integrals", "integral-area"],
      ["eigenvalues-transformations", "vector"],
    ] as const;
    for (const [id, kind] of figures) {
      const node = getNode(id);
      expect(node?.diagram?.kind, id).toBe(kind);
      expect(node?.workedExamples).toHaveLength(2);
      for (const example of node?.workedExamples ?? []) {
        expect(example.diagram?.kind, `${id} ${example.title}`).toBe(kind);
      }
    }
    expect(getNode("quadratic-formula")?.diagram).toMatchObject({ showLabels: true });
    expect(getNode("quadratic-formula")?.workedExamples[0]?.diagram).toMatchObject({
      showLabels: true,
    });
    expect(getNode("unit-circle-radians")?.diagram).toMatchObject({
      kind: "unit-circle",
      sineLabel: "1/2",
      cosineLabel: "√3/2",
    });
  });

  it("gives each foundational node a learn-card figure and two worked examples", () => {
    expect(KNOWLEDGE_GRAPH.length).toBe(63);
    const figures = [
      ["integers-negatives", "number-line"],
      ["fraction-meaning", "fraction-bar"],
      ["fraction-add-sub", "fraction-bar"],
      ["fraction-mul-div", "fraction-bar"],
      ["decimal-place-ops", "number-line"],
      ["fractions-decimals-conv", "fraction-bar"],
      ["signed-arithmetic", "number-line"],
      ["ratios-rates", "tape-diagram"],
      ["proportions", "tape-diagram"],
      ["percent-basics", "tape-diagram"],
      ["percent-change", "tape-diagram"],
      ["word-problem-modeling", "tape-diagram"],
      ["exponents-roots", "tape-diagram"],
    ] as const;
    for (const [id, kind] of figures) {
      const node = getNode(id);
      expect(node?.diagram?.kind, id).toBe(kind);
      expect(node?.workedExamples).toHaveLength(2);
      expect(JSON.stringify(node?.diagram), id).not.toContain("$");
      expect(node?.id).toBe(id);
    }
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
      if (node.calculusBridge) expectCleanMath(node.calculusBridge);
      for (const example of node.workedExamples) {
        expectCleanMath(example.prompt);
        for (const step of example.steps) expectCleanMath(step);
      }
    }
  });

  it("gives every tier 1–8 node an inline calculus bridge and omits tiers 9–10", () => {
    expect(KNOWLEDGE_GRAPH.length).toBe(63);
    const tierOneToEight = KNOWLEDGE_GRAPH.filter((node) => node.tier <= 8);
    const tierNineAndTen = KNOWLEDGE_GRAPH.filter((node) => node.tier >= 9);
    expect(tierOneToEight).toHaveLength(51);
    expect(tierNineAndTen).toHaveLength(12);

    const originalIds = [
      "fraction-meaning",
      "fraction-mul-div",
      "integer-exponents",
      "slope-intercept",
      "factoring-quadratics",
      "rational-radical-expressions",
      "exponentials-logarithms",
      "unit-circle-radians",
    ] as const;

    for (const node of tierOneToEight) {
      expect(node.calculusBridge, node.id).toEqual(expect.any(String));
      const bridge = node.calculusBridge ?? "";
      expect(bridge, node.id).not.toContain("$$");
      expect(bridge, node.id).not.toContain("\\dfrac");
      expect(bridge, node.id).not.toMatch(/\bGED\b/i);
      const mathParts = splitMath(bridge).filter((part) => part.kind === "math");
      expect(
        mathParts.some((part) => part.display === false),
        node.id,
      ).toBe(true);
      expect(
        mathParts.every((part) => part.display === false),
        node.id,
      ).toBe(true);
      expectCleanMath(bridge);
    }

    for (const node of tierNineAndTen) {
      expect(node.calculusBridge, node.id).toBeUndefined();
    }

    for (const id of originalIds) {
      const node = getNode(id);
      expect(node?.tier, id).toBeLessThanOrEqual(8);
      expect(node?.calculusBridge, id).toContain("\\frac");
    }

    expect(JSON.stringify(KNOWLEDGE_GRAPH)).not.toMatch(/\bGED\b/i);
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
