import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import { checkMathAnswer } from "./answerCheck";
import { formatChoiceToMath } from "./MathFormat";
import {
  generateProblem,
  generateProblemBatch,
  getRegisteredGeneratorIds,
} from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";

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

const DIAGRAM_NODES = [
  "slope-intercept",
  "linear-systems",
  "perimeter-area",
  "circles",
  "angles-triangles",
  "pythagorean-theorem",
  "factoring-quadratics",
  "graphing-lines",
  "graphing-systems",
  "distance-midpoint",
  "parallel-transversals",
  "similar-triangles",
  "surface-area-volume",
  "right-triangle-trig",
] as const;

describe("DeltaMu Dynamic Problem Generators", () => {
  it("registers a working generator for every node in the graph", () => {
    const registered = new Set(getRegisteredGeneratorIds());
    for (const node of KNOWLEDGE_GRAPH) {
      expect(registered.has(node.id)).toBe(true);
      const p = generateProblem(node.id, 12345);
      expect(p.prompt.length).toBeGreaterThan(5);
      expect(p.choices).toHaveLength(4);
      expect(new Set(p.choices).size).toBe(4);
      expect(p.choices).toContain(p.answer);
      expect(p.steps.length).toBeGreaterThanOrEqual(2);
      expect(checkMathAnswer(p.answer, p.answer, p.acceptableAnswers)).toBe(true);
    }
  });

  it("draws an inline diagram for algebra and geometry problems", () => {
    for (const nodeId of DIAGRAM_NODES) {
      for (let seed = 1; seed <= 6; seed++) {
        const problem = generateProblem(nodeId, seed * 19);
        expect(problem.diagram?.kind, nodeId).toBeTruthy();
      }
    }
  });

  it("grades a spaced factor pair and a spaced ordered pair", () => {
    const factored = generateProblem("factoring-quadratics", 7);
    const reversed = factored.answer.replace(
      /^\(x([+-]\d+)\)\(x([+-]\d+)\)$/,
      "(x$2)(x$1)",
    );
    const spaced = reversed.replaceAll("+", " + ").replaceAll("-", " - ");
    expect(checkMathAnswer(spaced, factored.answer, factored.acceptableAnswers)).toBe(true);

    const point = generateProblem("graphing-systems", 4).answer;
    expect(point).toMatch(/^\(\d+,\s*\d+\)$/);
    expect(checkMathAnswer(point.replace(",", ", "), point)).toBe(true);
    const swapped = point.replace(/^\((\d+),\s*(\d+)\)$/, "($2,$1)");
    const samePoint =
      point.replace(/^\((\d+),\s*(\d+)\)$/, "$1") === point.replace(/^\((\d+),\s*(\d+)\)$/, "$2");
    expect(checkMathAnswer(swapped, point)).toBe(samePoint);
  });

  it("produces distinct problems across a batch", () => {
    const batch = generateProblemBatch("two-step-equations", 5, 42);
    expect(batch).toHaveLength(5);
    const prompts = new Set(batch.map((p) => p.prompt));
    expect(prompts.size).toBe(5);
  });

  it("never puts equivalent decimal-fraction distractors in fraction-meaning", () => {
    const batch = generateProblemBatch("fraction-meaning", 10, 99);
    for (const p of batch) {
      for (const ch of p.choices) {
        expect(ch).not.toContain(".");
      }
    }
  });

  it("accepts spaced equivalents of upper-math answers", () => {
    for (const nodeId of UPPER_NODE_IDS) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(nodeId, s * 1013 + nodeId.length * 37);
        const spaced = p.answer
          .replace(/([+\-*/^=(),])/g, " $1 ")
          .replace(/\s+/g, " ")
          .trim();
        expect(checkMathAnswer(spaced, p.answer, p.acceptableAnswers), `${nodeId} :: ${p.answer}`).toBe(true);
        expect(
          checkMathAnswer(p.answer.replace(/\s+/g, ""), p.answer, p.acceptableAnswers),
          nodeId,
        ).toBe(true);
        expectCleanMath(p.prompt);
        expectCleanMath(p.hint);
        for (const step of p.steps) expectCleanMath(step);
        for (const mistake of p.mistakePatterns ?? []) expectCleanMath(mistake.diagnosis);
        for (const choice of p.choices) {
          if (choice !== p.answer) {
            expect(
              checkMathAnswer(choice, p.answer, p.acceptableAnswers, p.formatConstraint),
              `${nodeId} distractor ${choice} ~ ${p.answer}`,
            ).toBe(false);
          }
          const rendered = formatChoiceToMath(choice);
          if (rendered.includes("$")) expectCleanMath(rendered);
        }
      }
    }
  });

  it("fuzz-checks 25 seeds across every node for clean choices and self-grading", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(node.id, s * 1013 + node.id.length * 37);
        expect(p.choices).toHaveLength(4);
        expect(new Set(p.choices).size).toBe(4);
        expect(p.choices).toContain(p.answer);
        expect(
          checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
        ).toBe(true);
        for (const ch of p.choices) {
          expect(ch).not.toMatch(/\(\d+\)$/);
          expect(ch).not.toMatch(/\+\s*0(?:\b|$)/);
          expect(ch).not.toContain(".5/");
        }
      }
    }
  });
});
