import type {
  IntegralAreaSpec,
  ParabolaSpec,
  UnitCircleSpec,
  VectorSpec,
} from "@/features/stem/sampleLessons";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import { describeExpectedFormat } from "./answerFormat";
import { checkMathAnswer } from "./answerCheck";
import { diagnoseMistake, generateFreshTwin } from "./mentor";
import { formatChoiceToMath } from "./MathFormat";
import type { DifficultyLevel } from "./difficulty";
import { evaluateNumeric, sampleFunction } from "./mathEval";
import {
  generateProblem,
  generateProblemBatch,
  getRegisteredGeneratorIds,
} from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";
import type { GeneratedProblem } from "./types";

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

function unfactoredFromPrompt(prompt: string): string {
  const match = prompt.match(/^Factor \$(.+)\$\.$/);
  if (!match?.[1]) throw new Error(`Unparsed factor prompt: ${prompt}`);
  return match[1];
}

/** Move the first term behind the next one so the slip is not a string copy. */
function reorderedUnfactored(expr: string): string {
  const linear = expr.match(/^(\d+)x \+ (\d+)$/);
  if (linear) return `${linear[2]} + ${linear[1]}x`;

  const difference = expr.match(/^x\^2 - (\d+)$/);
  if (difference) return `-${difference[1]} + x^2`;

  const trinomial = expr.match(/^(\d*)x\^2 ([+-]) (?:(\d+)x|x) ([+-]) (\d+)$/);
  if (!trinomial) throw new Error(`Cannot reorder ${expr}`);
  const lead = trinomial[1] ? `${trinomial[1]}x^2` : "x^2";
  const midCoeff = trinomial[3] ?? "";
  const mid =
    trinomial[2] === "+"
      ? midCoeff
        ? `${midCoeff}x`
        : "x"
      : midCoeff
        ? `-${midCoeff}x`
        : "-x";
  const constant = trinomial[4] === "+" ? trinomial[5]! : `-${trinomial[5]}`;
  if (constant.startsWith("-")) return `${mid} + ${lead} - ${constant.slice(1)}`;
  return `${mid} + ${lead} + ${constant}`;
}

function productFromExpandPrompt(prompt: string): string {
  const match = prompt.match(/^Expand \$(.+)\$\.$/);
  if (!match?.[1]) throw new Error(`Unparsed expand prompt: ${prompt}`);
  return match[1];
}

function swappedProduct(expr: string): string {
  let depth = 0;
  for (let i = 0; i < expr.length - 1; i += 1) {
    if (expr[i] === "(") depth += 1;
    else if (expr[i] === ")") {
      depth -= 1;
      if (depth === 0 && expr[i + 1] === "(") {
        return `${expr.slice(i + 1)}${expr.slice(0, i + 1)}`;
      }
    }
  }
  throw new Error(`Cannot swap ${expr}`);
}

function formatQuadratic(a: number, b: number, c: number): string {
  const highToLow = [a, b, c];
  const parts: string[] = [];
  highToLow.forEach((coeff, index) => {
    if (coeff === 0) return;
    const power = 2 - index;
    const abs = Math.abs(coeff);
    const body =
      power === 0 ? String(abs) : power === 1 ? (abs === 1 ? "x" : `${abs}x`) : abs === 1 ? `x^${power}` : `${abs}x^${power}`;
    if (parts.length === 0) parts.push(coeff < 0 ? `-${body}` : body);
    else parts.push(coeff < 0 ? `- ${body}` : `+ ${body}`);
  });
  return parts.length === 0 ? "0" : parts.join(" ");
}

function addedConstantsAnswer(expr: string): string {
  const monic = expr.match(/^\(x([+-]\d+)\)\(x([+-]\d+)\)$/);
  if (monic) {
    const middle = Number(monic[1]) + Number(monic[2]);
    return formatQuadratic(1, middle, middle);
  }
  const nonmonic = expr.match(/^\(2x \+ (\d+)\)\(x \+ (\d+)\)$/);
  if (!nonmonic) throw new Error(`Unparsed product ${expr}`);
  const p = Number(nonmonic[1]);
  const q = Number(nonmonic[2]);
  return formatQuadratic(2, p + q, p * q);
}

function expectExpandedProduct(problem: GeneratedProblem, label: string, twinSeed: number) {
  expect(problem.formatConstraint, label).toBe("expanded-polynomial");
  expect(describeExpectedFormat(problem), label).toBe("Format: expanded polynomial");
  const product = productFromExpandPrompt(problem.prompt);
  const swapped = swappedProduct(product);
  expect(
    checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
    label,
  ).toBe(true);
  for (const accepted of problem.acceptableAnswers) {
    expect(
      checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      `${label} ${accepted}`,
    ).toBe(true);
  }
  for (const attempt of [product, swapped]) {
    expect(
      checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      `${label} constrained ${attempt}`,
    ).toBe(false);
    expect(
      checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers),
      `${label} unconstrained ${attempt}`,
    ).toBe(true);
    expect(diagnoseMistake(problem, attempt)?.patternId, `${label} ${attempt}`).toBe("left-unexpanded");
    expectCleanMath(diagnoseMistake(problem, attempt)?.diagnosis ?? "");
  }
  expect(problem.mistakePatterns?.[0]?.id, label).toBe("left-unexpanded");
  expect(problem.mistakePatterns?.[0]?.answer, label).toBe(product);
  expect(problem.mistakePatterns?.[0]?.diagnosis, label).toBe(
    "That product is still unexpanded. Distribute each factor and combine like powers.",
  );
  const slip = addedConstantsAnswer(product);
  const added = problem.mistakePatterns?.find((item) => item.id === "poly-added-constants");
  if (checkMathAnswer(slip, problem.answer, problem.acceptableAnswers)) {
    expect(added, label).toBeUndefined();
  } else {
    expect(added?.answer, label).toBe(slip);
    expect(
      checkMathAnswer(slip, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      label,
    ).toBe(false);
    expect(diagnoseMistake(problem, slip)?.patternId, label).toBe("poly-added-constants");
    expectCleanMath(added?.diagnosis ?? "");
  }
  const twin = generateFreshTwin(problem, twinSeed);
  expect(twin.patternId, label).toBe(problem.patternId);
  expect(twin.formatConstraint, label).toBe("expanded-polynomial");
  expect(twin.prompt, label).not.toBe(problem.prompt);
}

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

const DIAGRAM_NODE_SET = new Set<string>(DIAGRAM_NODES);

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

  it("draws an upper-math figure without printing the asked-for answer", () => {
    const kinds = {
      "unit-circle-radians": "unit-circle",
      "trig-identities-equations": "unit-circle",
      "quadratic-formula": "parabola",
      "derivative-applications": "parabola",
      "vectors-polar-intro": "vector",
      "eigenvalues-transformations": "vector",
      "definite-integrals": "integral-area",
    } as const;
    const seenAngles = new Set<string>();

    for (const [nodeId, kind] of Object.entries(kinds)) {
      for (const level of [undefined, 1, 2, 3] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem =
          level === undefined
            ? generateProblem(nodeId, seed * 17)
            : generateProblem(nodeId, seed * 17, level);
        expect(problem.diagram?.kind, `${nodeId} d${level ?? "core"}`).toBe(kind);
        if (problem.diagram?.kind === "unit-circle") {
          const spec = problem.diagram as UnitCircleSpec;
          seenAngles.add(problem.patternId ?? "");
          expect(spec.sineLabel).not.toBe(problem.answer);
          expect(spec.cosineLabel).not.toBe(problem.answer);
          if (
            problem.patternId === "unit-circle-sine" ||
            problem.patternId === "unit-circle-cosine" ||
            problem.patternId === "degrees-to-radians" ||
            problem.patternId === "straight-angle-radians" ||
            problem.patternId === "obtuse-radians"
          ) {
            expect(spec.sineLabel).toBeUndefined();
            expect(spec.cosineLabel).toBeUndefined();
            expect(spec.showLabels).not.toBe(true);
          }
        }
        if (problem.diagram?.kind === "parabola") {
          const spec = problem.diagram as ParabolaSpec;
          expect(spec.showLabels).toBe(false);
          expect(Number.isFinite(spec.vertexX)).toBe(true);
          expect(Number.isFinite(spec.vertexY)).toBe(true);
        }
        if (problem.diagram?.kind === "vector") {
          const spec = problem.diagram as VectorSpec;
          for (const label of [spec.label, spec.label2]) {
            if (!label) continue;
            expect(label).not.toBe(problem.answer);
            expect(label.includes(problem.answer)).toBe(false);
          }
        }
        if (problem.diagram?.kind === "integral-area") {
          const spec = problem.diagram as IntegralAreaSpec;
          expect(spec.power).toBeGreaterThan(0);
          expect(JSON.stringify(spec).includes(`"${problem.answer}"`)).toBe(false);
          if (problem.patternId === "u-sub-linear") {
            expect(JSON.stringify(spec).includes(problem.answer)).toBe(false);
            expect(spec).toMatchObject({ from: 0, power: 1, coeff: 2 });
          }
        }
      }
      }
    }

    expect(seenAngles.has("degrees-to-radians")).toBe(true);
    expect(seenAngles.has("unit-circle-sine") || seenAngles.has("unit-circle-cosine")).toBe(true);
  });

  it("draws foundational drill figures without dollar signs or the answer", () => {
    for (let seed = 1; seed <= 15; seed += 1) {
      const line = generateProblem("integers-negatives", seed);
      expect(line.diagram?.kind, `integers ${seed}`).toBe("number-line");
      if (line.diagram?.kind === "number-line") {
        const moved = line.prompt.match(/Start at \$(-?\d+)\$ on a number line and move \$(\d+)\$/);
        expect(moved, line.prompt).toBeTruthy();
        const start = Number(moved?.[1]);
        const move = Number(moved?.[2]);
        expect(line.diagram.zero).toBe(true);
        expect(line.diagram.points).toEqual([{ at: start, label: String(start) }]);
        expect(line.diagram.hop).toEqual({ from: start, to: start + move, label: `+${move}` });
        expect(line.diagram.hop?.label).not.toBe(line.answer);
        expect(line.diagram.points?.some((point) => point.label === line.answer)).toBe(false);
        expect(JSON.stringify(line.diagram)).not.toContain("$");
      }

      const meaning = generateProblem("fraction-meaning", seed);
      expect(meaning.diagram?.kind).toBe("fraction-bar");
      if (meaning.diagram?.kind === "fraction-bar") {
        const fraction = meaning.prompt.match(/\\frac\{(\d+)\}\{(\d+)\}/);
        expect(fraction, meaning.prompt).toBeTruthy();
        const filled = Number(fraction?.[1]);
        const parts = Number(fraction?.[2]);
        expect(meaning.diagram.bars).toHaveLength(1);
        expect(meaning.diagram.bars[0]).toEqual({ parts, filled });
        expect(parts).toBeGreaterThan(0);
        expect(parts).toBeLessThanOrEqual(36);
        expect(meaning.diagram.bars[0]?.label).toBeUndefined();
        expect(JSON.stringify(meaning.diagram)).not.toContain("$");
        expect(JSON.stringify(meaning.diagram)).not.toContain(meaning.answer);
      }

      const sum = generateProblem("fraction-add-sub", seed);
      expect(sum.diagram?.kind).toBe("fraction-bar");
      if (sum.diagram?.kind === "fraction-bar") {
        const addends = [...sum.prompt.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)];
        expect(addends).toHaveLength(2);
        expect(sum.diagram.bars).toHaveLength(2);
        expect(sum.diagram.bars[0]?.parts).toBe(Number(addends[0]?.[2]));
        expect(sum.diagram.bars[0]?.filled).toBe(Number(addends[0]?.[1]));
        expect(sum.diagram.bars[1]?.parts).toBe(Number(addends[1]?.[2]));
        expect(sum.diagram.bars[1]?.filled).toBe(Number(addends[1]?.[1]));
        for (const bar of sum.diagram.bars) {
          expect(bar.label).not.toBe(sum.answer);
          expect(bar.label ?? "").not.toContain("$");
        }
      }

      const percent = generateProblem("percent-basics", seed);
      expect(percent.diagram?.kind).toBe("tape-diagram");
      if (percent.diagram?.kind === "tape-diagram") {
        const parsed = percent.prompt.match(/\$(\d+)\\%\$ of \$(\d+)\$/);
        expect(parsed, percent.prompt).toBeTruthy();
        const pct = Number(parsed?.[1]);
        const whole = Number(parsed?.[2]);
        expect(percent.diagram.whole).toBe(String(whole));
        expect(percent.diagram.segments).toEqual([
          { size: pct, label: `${pct}%` },
          { size: 100 - pct, label: `${100 - pct}%` },
        ]);
        expect(percent.diagram.whole).not.toBe(percent.answer);
        for (const segment of percent.diagram.segments) {
          expect(segment.label?.endsWith("%")).toBe(true);
          expect(segment.label).not.toBe(percent.answer);
          expect(segment.label ?? "").not.toContain("$");
        }
        expect(JSON.stringify(percent.diagram).includes(`"${percent.answer}"`)).toBe(false);
      }
    }

    const dense = generateProblem("fraction-meaning", 30);
    expect(dense.diagram?.kind).toBe("fraction-bar");
    if (dense.diagram?.kind === "fraction-bar") {
      expect(dense.diagram.bars[0]?.parts).toBe(36);
      expect(dense.diagram.bars[0]?.filled).toBe(30);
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

  it("describes a format cue without leaking the answer across every node and seed", () => {
    const allowed = new Set<string | null>([
      null,
      "Format: simplified fraction",
      "Format: decimal",
      "Format: canceled quotient",
      "Format: factored product",
      "Format: expanded polynomial",
      "Format: standard form",
      "Format: simplified radical",
      "Format: exact value",
      "Format: exact radian",
      "Format: evaluated exponent",
      "Format: evaluated number",
      "Format: evaluated decimal",
      "Format: ordered pair (x, y)",
      "Format: vector ⟨a, b⟩",
      "Format: inequality",
      "Format: equation",
    ]);
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(node.id, s * 1013 + node.id.length * 37);
        const cue = describeExpectedFormat(p);
        expect(allowed.has(cue), `${node.id} :: ${p.answer} -> ${cue}`).toBe(true);
        if (!cue) continue;
        expect(cue, p.answer).not.toMatch(/\d/);
        for (const token of p.answer.match(/\d+(?:\.\d+)?/g) ?? []) {
          expect(cue, `${node.id} leaked ${token} from ${p.answer}`).not.toContain(token);
        }
        if (p.answer.length >= 4) {
          expect(cue.includes(p.answer), `${node.id} leaked ${p.answer}`).toBe(false);
          expect(cue.includes(p.answer.replace(/\s+/g, "")), p.answer).toBe(false);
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

  it("gives every node a mentor pattern and a non-colliding slip across 25 seeds", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(node.id, s * 1013 + node.id.length * 37);
        expect(Boolean(p.patternId && p.patternId.trim()), node.id).toBe(true);
        expect(p.mistakePatterns?.length ?? 0, `${node.id} seed ${s}`).toBeGreaterThanOrEqual(1);
        for (const mistake of p.mistakePatterns ?? []) {
          expect(
            checkMathAnswer(mistake.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
            `${node.id} ${p.patternId} ${mistake.id} ${mistake.answer} ~ ${p.answer}`,
          ).toBe(false);
          expectCleanMath(mistake.diagnosis);
        }
      }
    }
  });
});

const FLAGSHIP_NODES = [
  "place-value",
  "multi-digit-ops",
  "factors-multiples",
  "integers-negatives",
  "fraction-meaning",
  "fraction-mul-div",
  "decimal-place-ops",
  "fractions-decimals-conv",
  "ratios-rates",
  "proportions",
  "percent-basics",
  "percent-change",
  "word-problem-modeling",
  "order-of-ops",
  "fraction-add-sub",
  "signed-arithmetic",
  "two-step-equations",
  "multi-step-equations",
  "linear-inequalities",
  "exponents-roots",
  "scientific-notation",
  "algebra-expressions",
  "like-terms-distributive",
  "integer-exponents",
  "one-step-equations",
  "slope-intercept",
  "linear-systems",
  "perimeter-area",
  "circles",
  "angles-triangles",
  "pythagorean-theorem",
  "stats-probability",
  "distance-midpoint",
  "parallel-transversals",
  "similar-triangles",
  "surface-area-volume",
  "right-triangle-trig",
  "factoring-quadratics",
  "polynomial-operations",
  "quadratic-formula",
  "rational-radical-expressions",
  "complex-numbers",
  "sequences-series",
  "derivatives-power-chain",
  "limits-continuity",
  "exponentials-logarithms",
  "unit-circle-radians",
  "trig-identities-equations",
  "function-composition-inverses",
  "vectors-polar-intro",
  "derivative-applications",
  "definite-integrals",
  "matrix-operations",
  "determinants-inverses",
  "eigenvalues-transformations",
  "graphing-lines",
  "graphing-systems",
  "domain-range-asymptotes",
  "product-quotient-rules",
  "implicit-logarithmic-diff",
  "lhopital-indeterminate-limits",
  "u-substitution-integrals",
  "related-rates-optimization",
] as const;

const GRAPH_PRESET_PATTERNS = new Set([
  "graph-intersection",
  "definite-power",
  "definite-power-bounds",
  "u-sub-linear",
  "power-rule",
  "exp-solve",
  "exp-solve-shift",
  "quadratic-discriminant",
  "vertical-asymptote-linear",
  "horizontal-asymptote-ratio",
  "rational-vertical-asymptote-factored",
]);

const GRAPH_PRESET_SYNTAX = /^[0-9x+\-*/^().\s]+$/;

const GRAPH_SAMPLE = {
  xMin: -10,
  xMax: 10,
  yMin: -10,
  yMax: 10,
  samples: 320,
  angleUnit: "rad" as const,
};

function fractionValue(text: string): number {
  const match = text.match(/^(-?\d+)(?:\/(\d+))?$/);
  if (!match) throw new Error(`Not a fraction: ${text}`);
  return match[2] ? Number(match[1]) / Number(match[2]) : Number(match[1]);
}

function presetRevealsAnswer(
  expr: string,
  answer: string,
  acceptableAnswers: string[],
): boolean {
  if (expr === answer || acceptableAnswers.includes(expr)) return true;
  const numeric = evaluateNumeric(expr, { angleUnit: "rad" });
  if (!numeric.ok) return false;
  if (String(numeric.value) === answer || acceptableAnswers.includes(String(numeric.value))) return true;
  const targets = [answer, ...acceptableAnswers];
  return targets.some((item) => {
    const value = Number(item);
    return Number.isFinite(value) && numeric.value === value;
  });
}

function gcdPair(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmPair(a: number, b: number): number {
  return Math.abs(a * b) / gcdPair(a, b);
}

function milliString(milli: number): string {
  const whole = Math.trunc(milli / 1000);
  const digits = String(milli % 1000).padStart(3, "0").replace(/0+$/, "");
  return digits.length > 0 ? `${whole}.${digits}` : String(whole);
}

function readPlacePrompt(prompt: string): { digit: string; num: string; place: number } {
  const match = prompt.match(/What is the value of the digit \$(\d)\$ in \$([\d,]+)\$\?/);
  expect(match, prompt).toBeTruthy();
  const digit = match?.[1] ?? "";
  const num = (match?.[2] ?? "").replace(/,/g, "");
  return { digit, num, place: num.length - 1 - num.indexOf(digit) };
}

function diagramLabels(diagram: NonNullable<GeneratedProblem["diagram"]>): string[] {
  switch (diagram.kind) {
    case "coordinate":
      return [
        ...(diagram.label ? [diagram.label] : []),
        ...(diagram.points ?? []).flatMap((point) => (point.label ? [point.label] : [])),
      ];
    case "rectangle":
      return [diagram.wLabel, diagram.hLabel, diagram.areaLabel].filter((label): label is string => Boolean(label));
    case "circle":
      return diagram.label ? [diagram.label] : [];
    case "angle":
      return diagram.label ? [diagram.label] : [`${diagram.degrees}°`];
    case "right-triangle":
      return [diagram.adjacent, diagram.opposite, diagram.hypotenuse, diagram.angle ?? ""].filter((label) => label.length > 0);
    case "triangle":
      return [
        diagram.angles?.top,
        diagram.angles?.left,
        diagram.angles?.right,
        diagram.exteriorAngle,
        diagram.sides?.base,
        diagram.sides?.left,
        diagram.sides?.right,
        diagram.altitude,
      ].filter((label): label is string => Boolean(label));
    case "similar":
      return [diagram.leftBase, diagram.leftHeight, diagram.rightBase, diagram.rightHeight];
    case "prism":
      return [diagram.length, diagram.width, diagram.height];
    case "cylinder":
      return [diagram.radius, diagram.height];
    default:
      return [];
  }
}

function givenAngleMatchesPrompt(problem: GeneratedProblem, label: string): boolean {
  if (problem.diagram?.kind !== "triangle") return false;
  const diagram = problem.diagram;
  const unknownMarked =
    diagram.angles?.top === "?" ||
    diagram.angles?.left === "?" ||
    diagram.angles?.right === "?" ||
    diagram.exteriorAngle === "?";
  if (!unknownMarked) return false;
  const given = [...problem.prompt.matchAll(/\$(\d+)\^\\circ\$/g)].map((match) => `${match[1]}°`);
  return given.includes(label);
}

function assertCleanDiagram(problem: GeneratedProblem) {
  const diagram = problem.diagram;
  expect(diagram, problem.prompt).toBeTruthy();
  if (!diagram) return;
  const raw = JSON.stringify(diagram);
  expect(raw, problem.prompt).not.toContain("$");
  expect(raw, problem.prompt).not.toContain("currentColor");
  expect(raw, problem.prompt).not.toMatch(/#[0-9A-Fa-f]{3,8}/);
  const labels = diagramLabels(diagram);
  const secret = new Set([problem.answer, ...(problem.acceptableAnswers ?? [])]);
  for (const label of labels) {
    if (!secret.has(label)) continue;
    // An isosceles triangle can show a given angle that equals the unknown
    // third angle (60°, 60°, 60°). That label is the given measure from the
    // prompt. The unknown slot itself stays "?".
    expect(givenAngleMatchesPrompt(problem, label), `${problem.prompt} :: ${label}`).toBe(true);
  }
  if (diagram.kind === "transversal") {
    expect(diagram.ask, problem.prompt).not.toBe(diagram.given);
  }
  if (diagram.kind === "circle") {
    expect(String(diagram.radius), problem.prompt).not.toBe(problem.answer);
  }
}

function assertRampFigure(problem: GeneratedProblem) {
  expect(problem.graphPreset, problem.prompt).toBeUndefined();
  expect(problem.steps.length, problem.prompt).toBeGreaterThanOrEqual(2);
  expect(problem.mistakePatterns?.length ?? 0, problem.prompt).toBeGreaterThanOrEqual(1);
  const diagram = problem.diagram;
  if (!diagram) return;
  expect(["number-line", "fraction-bar", "tape-diagram"], problem.prompt).toContain(diagram.kind);
  const texts: string[] = [];
  if (diagram.kind === "number-line") {
    for (const point of diagram.points ?? []) {
      if (point.label) texts.push(point.label);
    }
    if (diagram.hop?.label) texts.push(diagram.hop.label);
  } else if (diagram.kind === "fraction-bar") {
    for (const bar of diagram.bars) {
      if (bar.label) texts.push(bar.label);
    }
  } else if (diagram.kind === "tape-diagram") {
    if (diagram.whole) texts.push(diagram.whole);
    if (diagram.compare) texts.push(diagram.compare);
    for (const segment of diagram.segments) {
      if (segment.label) texts.push(segment.label);
    }
  }
  expect(texts, problem.prompt).not.toContain(problem.answer);
  expect(JSON.stringify(diagram), problem.prompt).not.toContain("$");
}

function expectHiddenUnitCircle(problem: GeneratedProblem) {
  expect(problem.diagram?.kind, problem.prompt).toBe("unit-circle");
  if (problem.diagram?.kind !== "unit-circle") return;
  expect(problem.diagram.sineLabel).toBeUndefined();
  expect(problem.diagram.cosineLabel).toBeUndefined();
  expect(problem.diagram.showLabels).not.toBe(true);
  expect(problem.diagram.sineLabel).not.toBe(problem.answer);
  expect(problem.diagram.cosineLabel).not.toBe(problem.answer);
}

function expectSafeVector(problem: GeneratedProblem) {
  expect(problem.diagram?.kind, problem.prompt).toBe("vector");
  if (problem.diagram?.kind !== "vector") return;
  for (const label of [problem.diagram.label, problem.diagram.label2]) {
    if (!label) continue;
    expect(label, problem.prompt).not.toBe(problem.answer);
    expect(label.includes(problem.answer), `${problem.prompt} :: ${label}`).toBe(false);
  }
}

function withoutRamp<T extends { id: string; difficulty?: DifficultyLevel }>(problem: T) {
  const { id: _id, difficulty: _difficulty, ...rest } = problem;
  void _id;
  void _difficulty;
  return rest;
}

describe("mastery difficulty ramps", () => {
  it("keeps an omitted difficulty on the legacy id and body", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const seed = s * 1013 + node.id.length * 37;
        const omitted = generateProblem(node.id, seed);
        expect(omitted).toEqual(generateProblem(node.id, seed));
        expect(omitted).not.toHaveProperty("difficulty");
        expect(omitted.id).toBe(`${node.id}-${seed.toString(36)}`);

        const core = generateProblem(node.id, seed, 2);
        expect(core.difficulty).toBe(2);
        expect(core.id).toBe(`${node.id}-d2-${seed.toString(36)}`);
        expect(withoutRamp(core)).toEqual(withoutRamp(omitted));
      }
    }
  });

  it("keeps a clean non-colliding slip for every node, level, and seed", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of [1, 2, 3] as const) {
        for (let s = 1; s <= 25; s++) {
          const seed = s * 1013 + node.id.length * 37;
          const problem = generateProblem(node.id, seed, level);
          expect(problem.difficulty, node.id).toBe(level);
          expect(problem.id).toBe(`${node.id}-d${level}-${seed.toString(36)}`);
          expect(problem.patternId, `${node.id} d${level}`).toBeTruthy();
          expect(problem.mistakePatterns?.length ?? 0, `${node.id} d${level} seed ${s}`).toBeGreaterThanOrEqual(1);
          expect(problem.choices).toHaveLength(4);
          expect(new Set(problem.choices).size).toBe(4);
          expect(problem.choices).toContain(problem.answer);
          expect(problem.steps.length, `${node.id} d${level} seed ${s}`).toBeGreaterThanOrEqual(2);
          expect(
            checkMathAnswer(
              problem.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${node.id} d${level} ${problem.prompt}`,
          ).toBe(true);
          expectCleanMath(problem.prompt);
          expectCleanMath(problem.hint);
          for (const step of problem.steps) expectCleanMath(step);
          for (const mistake of problem.mistakePatterns ?? []) {
            expect(
              checkMathAnswer(
                mistake.answer,
                problem.answer,
                problem.acceptableAnswers,
                problem.formatConstraint,
              ),
              `${node.id} d${level} ${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
            ).toBe(false);
            expectCleanMath(mistake.diagnosis);
          }
        }
      }
    }
  }, 20_000);

  it("leaves non-flagship problems unchanged across the three levels", () => {
    const flagship = new Set<string>(FLAGSHIP_NODES);
    expect([...flagship].sort()).toEqual(KNOWLEDGE_GRAPH.map((node) => node.id).sort());
    for (const node of KNOWLEDGE_GRAPH) {
      if (flagship.has(node.id)) continue;
      const seed = 1013 + node.id.length * 37;
      const warm = generateProblem(node.id, seed, 1);
      const hard = generateProblem(node.id, seed, 3);
      expect(withoutRamp(warm), node.id).toEqual(withoutRamp(hard));
    }
  });

  it("separates warm-up from the mastery check on every flagship node", () => {
    const factoringModes = new Set<string>();
    const derivativeModes = new Set<string>();
    const integralModes = new Set<string>();
    let triangleAreaFigures = 0;
    for (const nodeId of FLAGSHIP_NODES) {
      for (let s = 1; s <= 25; s++) {
        const seed = s * 1013 + nodeId.length * 37;
        const warm = generateProblem(nodeId, seed, 1);
        const hard = generateProblem(nodeId, seed, 3);
        expect(warm.prompt, nodeId).not.toBe(hard.prompt);
        if (DIAGRAM_NODE_SET.has(nodeId)) {
          assertCleanDiagram(warm);
          assertCleanDiagram(hard);
        }

        if (
          nodeId === "place-value" ||
          nodeId === "multi-digit-ops" ||
          nodeId === "factors-multiples" ||
          nodeId === "integers-negatives" ||
          nodeId === "fraction-meaning" ||
          nodeId === "fraction-mul-div" ||
          nodeId === "decimal-place-ops" ||
          nodeId === "fractions-decimals-conv" ||
          nodeId === "ratios-rates" ||
          nodeId === "proportions" ||
          nodeId === "percent-basics" ||
          nodeId === "percent-change" ||
          nodeId === "word-problem-modeling"
        ) {
          assertRampFigure(warm);
          assertRampFigure(hard);
          for (const problem of [warm, hard]) {
            expect(
              checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
              problem.prompt,
            ).toBe(true);
            for (const mistake of problem.mistakePatterns ?? []) {
              const equivalent = checkMathAnswer(
                mistake.answer,
                problem.answer,
                problem.acceptableAnswers,
              );
              if (
                mistake.id === "fraction-left-unreduced" ||
                (mistake.id === "expression-left-unevaluated" &&
                  (nodeId === "multi-digit-ops" ||
                    nodeId === "decimal-place-ops" ||
                    nodeId === "percent-basics" ||
                    nodeId === "percent-change" ||
                    nodeId === "factors-multiples" ||
                    nodeId === "integers-negatives" ||
                    nodeId === "ratios-rates" ||
                    nodeId === "proportions" ||
                    nodeId === "fraction-meaning" ||
                    nodeId === "place-value" ||
                    nodeId === "word-problem-modeling"))
              ) {
                expect(equivalent, `${nodeId} ${mistake.answer}`).toBe(true);
                expect(
                  checkMathAnswer(
                    mistake.answer,
                    problem.answer,
                    problem.acceptableAnswers,
                    problem.formatConstraint,
                  ),
                  `${nodeId} ${mistake.answer}`,
                ).toBe(false);
              } else {
                expect(
                  equivalent,
                  `${nodeId} ${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
                ).toBe(false);
              }
            }
          }
        }

        if (nodeId === "place-value") {
          const warmPlace = readPlacePrompt(warm.prompt);
          const hardPlace = readPlacePrompt(hard.prompt);
          expect(warmPlace.num).toHaveLength(3);
          expect(new Set(warmPlace.num).size).toBe(warmPlace.num.length);
          expect([1, 2]).toContain(warmPlace.place);
          expect(warm.answer).toBe(String(Number(warmPlace.digit) * 10 ** warmPlace.place));
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.steps).toHaveLength(2);
          expect(warm.diagram).toBeUndefined();
          expect(warm.mistakePatterns?.some((item) => item.id === "read-face-value")).toBe(true);
          expect([5, 6]).toContain(hardPlace.num.length);
          expect(new Set(hardPlace.num).size).toBe(hardPlace.num.length);
          expect([4, 5]).toContain(hardPlace.place);
          if (hardPlace.num.length === 5) expect(hardPlace.place).toBe(4);
          if (hardPlace.place === 5) expect(hardPlace.num.length).toBe(6);
          expect(hard.answer).toBe(String(Number(hardPlace.digit) * 10 ** hardPlace.place));
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.steps).toHaveLength(2);
          expect(hard.diagram).toBeUndefined();
          expect(hard.mistakePatterns?.some((item) => item.id === "read-face-value")).toBe(true);
        }
        if (nodeId === "multi-digit-ops") {
          const warmProduct = warm.prompt.match(/^Compute \$(\d+) \\times (\d+)\$\.$/);
          const warmDiff = warm.prompt.match(/^Compute \$(\d+) - (\d+)\$\.$/);
          if (warmProduct) {
            expect(warmProduct[1]).toHaveLength(2);
            expect(warmProduct[2]).toHaveLength(1);
            expect(warm.answer).toBe(String(Number(warmProduct[1]) * Number(warmProduct[2])));
            expect(warm.mistakePatterns?.some((item) => item.id === "dropped-ones-partial")).toBe(true);
          } else {
            expect(warmDiff, warm.prompt).toBeTruthy();
            expect(warmDiff?.[1]).toHaveLength(2);
            expect(warmDiff?.[2]).toHaveLength(2);
            expect(Number(warmDiff?.[1])).toBeGreaterThan(Number(warmDiff?.[2]));
            expect(warm.answer).toBe(String(Number(warmDiff?.[1]) - Number(warmDiff?.[2])));
            expect(warm.mistakePatterns?.some((item) => item.id === "regroup-off-by-ten")).toBe(true);
          }
          const hardProduct = hard.prompt.match(/^Compute \$(\d+) \\times (\d+)\$\.$/);
          const hardDiff = hard.prompt.match(/^Compute \$(\d+) - (\d+)\$\.$/);
          if (hardProduct) {
            expect(hardProduct[1]).toHaveLength(3);
            expect(hardProduct[2]).toHaveLength(2);
            expect(hard.answer).toBe(String(Number(hardProduct[1]) * Number(hardProduct[2])));
            expect(hard.mistakePatterns?.some((item) => item.id === "dropped-ones-partial")).toBe(true);
          } else {
            expect(hardDiff, hard.prompt).toBeTruthy();
            expect(hardDiff?.[1]).toHaveLength(3);
            expect(hardDiff?.[2]).toHaveLength(3);
            expect(Number(hardDiff?.[1])).toBeGreaterThan(Number(hardDiff?.[2]));
            expect(Number(hardDiff?.[1]?.[2])).toBeLessThan(Number(hardDiff?.[2]?.[2]));
            expect(hard.answer).toBe(String(Number(hardDiff?.[1]) - Number(hardDiff?.[2])));
            expect(hard.mistakePatterns?.some((item) => item.id === "regroup-off-by-ten")).toBe(true);
          }
        }
        if (nodeId === "factors-multiples") {
          const gcf = warm.prompt.match(/\\text\{GCF\}\((\d+), (\d+)\)/);
          expect(gcf, warm.prompt).toBeTruthy();
          expect(warm.prompt).not.toContain("LCM");
          const left = Number(gcf?.[1]);
          const right = Number(gcf?.[2]);
          expect(right % left).toBe(0);
          expect(warm.answer).toBe(String(gcdPair(left, right)));
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.mistakePatterns?.some((item) => item.id === "lcm-instead-of-gcf")).toBe(true);
          const lcmMatch = hard.prompt.match(/\\text\{LCM\}\((\d+), (\d+), (\d+)\)/);
          expect(lcmMatch, hard.prompt).toBeTruthy();
          const first = Number(lcmMatch?.[1]);
          const second = Number(lcmMatch?.[2]);
          const third = Number(lcmMatch?.[3]);
          expect(hard.answer).toBe(String(lcmPair(lcmPair(first, second), third)));
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.mistakePatterns?.some((item) => item.id === "product-instead-of-lcm")).toBe(true);
        }
        if (nodeId === "integers-negatives") {
          const movedRight = warm.prompt.match(
            /Start at \$(\d+)\$ on a number line and move \$(\d+)\$ units to the right/,
          );
          expect(movedRight, warm.prompt).toBeTruthy();
          expect(warm.prompt).not.toContain("left");
          expect(warm.answer).toBe(String(Number(movedRight?.[1]) + Number(movedRight?.[2])));
          expect(Number(warm.answer)).toBeGreaterThan(0);
          expect(warm.diagram?.kind).toBe("number-line");
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.mistakePatterns?.some((item) => item.id === "moved-left")).toBe(true);
          const movedLeft = hard.prompt.match(
            /Start at \$(\d+)\$ on a number line and move \$(\d+)\$ units to the left/,
          );
          expect(movedLeft, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(String(Number(movedLeft?.[1]) - Number(movedLeft?.[2])));
          expect(Number(hard.answer)).toBeLessThan(0);
          expect(hard.diagram?.kind).toBe("number-line");
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.mistakePatterns?.some((item) => item.id === "moved-right")).toBe(true);
        }
        if (nodeId === "fraction-meaning") {
          const unsimplified = warm.prompt.match(/Simplify \$\\frac\{(\d+)\}\{(\d+)\}\$/);
          expect(unsimplified, warm.prompt).toBeTruthy();
          const bigN = Number(unsimplified?.[1]);
          const bigD = Number(unsimplified?.[2]);
          expect(gcdPair(bigN, bigD)).toBe(2);
          expect(warm.answer).toBe(`${bigN / 2}/${bigD / 2}`);
          expect(warm.formatConstraint).toBe("simplified-fraction");
          expect(warm.diagram?.kind).toBe("fraction-bar");
          expect(warm.mistakePatterns?.some((item) => item.id === "divided-numerator-only")).toBe(true);
          const missing = hard.prompt.match(
            /\$\\frac\{\?\}\{(\d+)\} = \\frac\{(\d+)\}\{(\d+)\}\$/,
          );
          expect(missing, hard.prompt).toBeTruthy();
          const target = Number(missing?.[1]);
          const numerator = Number(missing?.[2]);
          const denominator = Number(missing?.[3]);
          expect(target % denominator).toBe(0);
          expect(hard.answer).toBe(String((numerator * target) / denominator));
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.diagram?.kind).toBe("fraction-bar");
          expect(hard.mistakePatterns?.some((item) => item.id === "copied-numerator")).toBe(true);
        }
        if (nodeId === "fraction-mul-div") {
          expect(warm.prompt).toContain("\\times");
          expect(warm.prompt).not.toContain("\\div");
          expect(warm.formatConstraint).toBe("simplified-fraction");
          expect(warm.diagram?.kind).toBe("fraction-bar");
          expect(warm.mistakePatterns?.some((item) => item.id === "added-denominators")).toBe(true);
          expect(hard.prompt).toContain("\\div");
          expect(hard.formatConstraint).toBe("simplified-fraction");
          expect(hard.diagram?.kind).toBe("fraction-bar");
          expect(hard.mistakePatterns?.some((item) => item.id === "forgot-reciprocal")).toBe(true);
        }
        if (nodeId === "decimal-place-ops") {
          const added = warm.prompt.match(/\$0\.(\d) \+ 0\.(\d)\$/);
          expect(added, warm.prompt).toBeTruthy();
          const tenths = Number(added?.[1]) + Number(added?.[2]);
          expect(warm.answer).toBe(`${Math.trunc(tenths / 10)}.${tenths % 10}`);
          expect(warm.formatConstraint).toBe("evaluated-decimal");
          expect(warm.diagram?.kind).toBe("number-line");
          expect(warm.mistakePatterns?.some((item) => item.id === "dropped-decimal-point")).toBe(true);
          const product = hard.prompt.match(/\$0\.(\d) \\times 0\.(\d)(\d)\$/);
          expect(product, hard.prompt).toBeTruthy();
          const hundredths = Number(product?.[2]) * 10 + Number(product?.[3]);
          expect(hundredths % 10).not.toBe(0);
          expect(hard.answer).toBe(milliString(Number(product?.[1]) * hundredths));
          expect(hard.formatConstraint).toBe("evaluated-decimal");
          expect(hard.diagram?.kind).toBe("number-line");
          expect(hard.mistakePatterns?.some((item) => item.id === "counted-two-decimal-places")).toBe(true);
        }
        if (nodeId === "fractions-decimals-conv") {
          expect(warm.prompt).toContain("to a decimal");
          expect(warm.formatConstraint).toBe("decimal");
          expect(warm.answer).toMatch(/^0\.\d$/);
          expect(warm.diagram?.kind).toBe("fraction-bar");
          expect(warm.mistakePatterns?.some((item) => item.id === "shifted-decimal")).toBe(true);
          expect(hard.prompt).toContain("simplified fraction");
          expect(hard.formatConstraint).toBe("simplified-fraction");
          expect(hard.answer).toMatch(/^\d+\/\d+$/);
          expect(hard.diagram).toBeUndefined();
          expect(hard.mistakePatterns?.some((item) => item.id === "reciprocal-of-decimal")).toBe(true);
        }
        if (nodeId === "ratios-rates") {
          const speed = warm.prompt.match(/\$(\d+)\$ miles in \$(\d+)\$ hours/);
          expect(speed, warm.prompt).toBeTruthy();
          expect(warm.prompt).toContain("miles per hour");
          expect(warm.answer).toBe(String(Number(speed?.[1]) / Number(speed?.[2])));
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.mistakePatterns?.some((item) => item.id === "subtracted-instead-of-divided")).toBe(true);
          const tickets = hard.prompt.match(/\$(\d+)\$ tickets cost \$\\\$(\d+)\$/);
          expect(tickets, hard.prompt).toBeTruthy();
          const other = hard.prompt.match(/what do \$(\d+)\$ tickets cost/);
          expect(other, hard.prompt).toBeTruthy();
          const pack = Number(tickets?.[1]);
          const total = Number(tickets?.[2]);
          const wanted = Number(other?.[1]);
          expect(hard.answer).toBe(String((total / pack) * wanted));
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.mistakePatterns?.some((item) => item.id === "reused-pack-price")).toBe(true);
        }
        if (nodeId === "proportions") {
          const doubled = warm.prompt.match(
            /\$\\frac\{(\d+)\}\{(\d+)\} = \\frac\{x\}\{(\d+)\}\$/,
          );
          expect(doubled, warm.prompt).toBeTruthy();
          expect(Number(doubled?.[3])).toBe(Number(doubled?.[2]) * 2);
          expect(warm.answer).toBe(String(Number(doubled?.[1]) * 2));
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.mistakePatterns?.some((item) => item.id === "added-the-scale-gap")).toBe(true);
          const unknown = hard.prompt.match(
            /\$\\frac\{(\d+)\}\{x\} = \\frac\{(\d+)\}\{(\d+)\}\$/,
          );
          expect(unknown, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(
            String((Number(unknown?.[1]) * Number(unknown?.[3])) / Number(unknown?.[2])),
          );
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.mistakePatterns?.some((item) => item.id === "forgot-to-divide")).toBe(true);
        }
        if (nodeId === "percent-basics") {
          const friendly = warm.prompt.match(/What is \$(\d+)\\%\$ of \$(\d+)\$\?/);
          expect(friendly, warm.prompt).toBeTruthy();
          expect(["10", "50"]).toContain(friendly?.[1]);
          expect(warm.answer).toBe(String((Number(friendly?.[1]) * Number(friendly?.[2])) / 100));
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "percent-as-multiplier")).toBe(true);
          const missingWhole = hard.prompt.match(/\$(\d+)\$ is \$(\d+)\\%\$ of what number\?/);
          expect(missingWhole, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(
            String((Number(missingWhole?.[1]) * 100) / Number(missingWhole?.[2])),
          );
          expect(hard.formatConstraint).toBe("evaluated-integer");
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "copied-the-part")).toBe(true);
        }
        if (nodeId === "percent-change") {
          const sale = warm.prompt.match(/A \$\\\$(\d+)\$ item is \$10\\%\$ off/);
          expect(sale, warm.prompt).toBeTruthy();
          expect(warm.prompt).toContain("sale price");
          expect(warm.answer).toBe(String(Number(sale?.[1]) - Number(sale?.[1]) / 10));
          expect(warm.formatConstraint).toBe("evaluated-decimal");
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "reported-discount-amount")).toBe(true);
          const raised = hard.prompt.match(/A \$\\\$(\d+)\$ item increases by \$(\d+)\\%\$/);
          expect(raised, hard.prompt).toBeTruthy();
          expect(hard.prompt).toContain("new price");
          const price = Number(raised?.[1]);
          const pct = Number(raised?.[2]);
          expect(hard.answer).toBe(String(price + (price * pct) / 100));
          expect(hard.formatConstraint).toBe("evaluated-decimal");
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "reported-increase-amount")).toBe(true);
        }
        if (nodeId === "word-problem-modeling") {
          const drive = warm.prompt.match(/\$(\d+)\$ miles per hour[\s\S]*\$(\d+)\$ hours/);
          expect(drive, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(String(Number(drive?.[1]) * Number(drive?.[2])));
          expect(warm.formatConstraint).toBe("evaluated-integer");
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "added-rate-and-time")).toBe(true);
          const taxi = hard.prompt.match(/flat \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per mile/);
          expect(taxi, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(`${taxi?.[2]}x + ${taxi?.[1]}`);
          expect(hard.formatConstraint).toBeUndefined();
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "swapped-flat-and-rate")).toBe(true);
        }

        if (nodeId === "order-of-ops") {
          expect(warm.prompt).toMatch(/\d \+ \d \\times \d/);
          expect(warm.prompt).not.toContain("(");
          expect(hard.prompt).toContain("(");
          expect(hard.prompt).toContain("^2");
        }
        if (nodeId === "fraction-add-sub") {
          const warmParts = [...warm.prompt.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)];
          const hardParts = [...hard.prompt.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)];
          expect(warmParts).toHaveLength(2);
          expect(warmParts[0]?.[2]).toBe(warmParts[1]?.[2]);
          expect(warm.prompt).toContain("+");
          expect(hardParts).toHaveLength(2);
          expect(hardParts[0]?.[2]).not.toBe(hardParts[1]?.[2]);
          expect(hard.prompt).toContain("-");
          const answer = hard.answer.match(/^(-?\d+)(?:\/(\d+))?$/);
          expect(answer, hard.answer).toBeTruthy();
          const value = answer?.[2] ? Number(answer[1]) / Number(answer[2]) : Number(answer?.[1]);
          expect(value).toBeGreaterThan(0);
        }
        if (nodeId === "signed-arithmetic") {
          expect(warm.prompt).toMatch(/\+ \(-/);
          expect(warm.prompt).not.toContain("\\times");
          expect(hard.prompt).toContain("\\times");
          expect(hard.prompt).toContain("- (-");
        }
        if (nodeId === "two-step-equations") {
          expect(warm.prompt).toMatch(/\$2x \+ /);
          expect(hard.prompt).toMatch(/-\d+x \+ /);
        }
        if (nodeId === "multi-step-equations") {
          expect(warm.prompt).toMatch(/\d+x \+ \d+ = \d+x \+ /);
          expect(warm.prompt).not.toContain("(");
          expect(hard.prompt).toContain("(x +");
        }
        if (nodeId === "linear-inequalities") {
          expect(warm.prompt).not.toMatch(/-\d+x/);
          expect(warm.prompt).toContain("<");
          expect(warm.answer.startsWith("x <")).toBe(true);
          expect(hard.prompt).toMatch(/-\d+x/);
          expect(hard.prompt).toContain("\\le");
          expect(hard.answer).toMatch(/^x >= /);
          expect(hard.mistakePatterns?.some((item) => item.id === "forgot-inequality-flip")).toBe(true);
        }
        if (nodeId === "exponents-roots") {
          expect(warm.prompt).toMatch(/\\sqrt\{\d+\}/);
          expect(warm.prompt).not.toContain("^");
          expect(hard.prompt).toContain("^3");
          expect(hard.prompt).toContain("\\sqrt");
        }
        if (nodeId === "scientific-notation") {
          expect(warm.prompt).toMatch(/\$\d \\times 10\^\{[12]\}\$/);
          expect(hard.prompt).toMatch(/\$\d\.\d \\times 10\^\{[45]\}\$/);
        }
        if (nodeId === "algebra-expressions") {
          expect(warm.prompt).toMatch(/Evaluate \$x \+ \d+\$/);
          expect(warm.prompt).not.toContain("x^2");
          expect(hard.prompt).toContain("x^2");
        }
        if (nodeId === "like-terms-distributive") {
          expect(warm.prompt).toMatch(/Simplify \$\d+x \+ \d+x\$\./);
          expect(warm.prompt).not.toContain("(");
          expect(hard.prompt).toContain("- (");
        }
        if (nodeId === "integer-exponents") {
          expect(warm.prompt).toContain("\\cdot");
          expect(warm.prompt).not.toContain("\\div");
          expect(hard.prompt).toContain("\\div");
          expect(hard.prompt).toContain(")^{");
        }
        if (nodeId === "one-step-equations") {
          expect(warm.prompt).toMatch(/\$x - \d+ = \d+\$/);
          expect(hard.prompt).toContain("\\frac{x}");
        }
        if (nodeId === "slope-intercept") {
          expect(warm.prompt).toContain("What is its slope?");
          expect(warm.diagram?.kind).toBe("coordinate");
          expect(hard.prompt).toContain("slope-intercept");
          expect(hard.answer).toMatch(/^-\d+x \+ \d+$/);
          expect(hard.diagram?.kind).toBe("coordinate");
        }
        if (nodeId === "linear-systems") {
          expect(warm.prompt).toContain("What is $x$?");
          expect(warm.prompt).toMatch(/\$y = \d+\$/);
          expect(hard.prompt).toContain("2x");
          expect(hard.answer).toMatch(/^\(\d+, \d+\)$/);
          expect(hard.diagram?.kind).toBe("coordinate");
        }
        if (nodeId === "perimeter-area") {
          expect(warm.prompt).toContain("square");
          expect(warm.prompt).toContain("perimeter");
          expect(hard.prompt).toContain("width");
          if (hard.diagram?.kind === "rectangle") expect(hard.diagram.hLabel).toBe("?");
          const core = generateProblem(nodeId, seed, 2);
          if (core.patternId === "triangle-area") {
            triangleAreaFigures += 1;
            expect(core.diagram?.kind, core.prompt).toBe("triangle");
            if (core.diagram?.kind === "triangle") {
              const base = core.prompt.match(/base \$(\d+)\$/);
              const height = core.prompt.match(/height \$(\d+)\$/);
              expect(base, core.prompt).toBeTruthy();
              expect(height, core.prompt).toBeTruthy();
              expect(core.diagram.sides?.base).toBe(base?.[1]);
              expect(core.diagram.altitude).toBe(height?.[1]);
              expect(core.diagram.altitude).not.toBe(core.answer);
              expect(core.diagram.sides?.base).not.toBe(core.answer);
            }
          }
        }
        if (nodeId === "circles") {
          expect(warm.prompt).toContain("diameter");
          expect(warm.prompt).not.toContain("area");
          const radius = warm.prompt.match(/radius \$(\d+)\$/);
          expect(radius, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(String(2 * Number(radius?.[1])));
          expect(hard.prompt).toContain("area");
          expect(hard.prompt).toContain("diameter");
          const diameter = hard.prompt.match(/diameter \$(\d+)\$/);
          expect(diameter, hard.prompt).toBeTruthy();
          const d = Number(diameter?.[1]);
          expect(d % 2).toBe(0);
          const r = d / 2;
          const hundredths = 314 * r * r;
          const whole = Math.trunc(hundredths / 100);
          const frac = hundredths % 100;
          const expected =
            frac === 0
              ? String(whole)
              : frac % 10 === 0
                ? `${whole}.${frac / 10}`
                : `${whole}.${String(frac).padStart(2, "0")}`;
          expect(hard.answer).toBe(expected);
        }
        if (nodeId === "angles-triangles") {
          expect(warm.prompt).toContain("complement");
          expect(hard.prompt).toContain("exterior");
          expect(hard.diagram?.kind).toBe("triangle");
          if (hard.diagram?.kind === "triangle") {
            expect(hard.diagram.exteriorAngle).toBe("?");
            const given = [...hard.prompt.matchAll(/\$(\d+)\^\\circ\$/g)].map((match) => `${match[1]}°`);
            expect(given, hard.prompt).toContain(hard.diagram.angles?.top);
            expect(given, hard.prompt).toContain(hard.diagram.angles?.left);
          }
          const core = generateProblem(nodeId, seed, 2);
          expect(core.patternId).toBe("triangle-third-angle");
          expect(core.diagram?.kind).toBe("triangle");
          if (core.diagram?.kind === "triangle") {
            expect(core.diagram.angles?.top).toBe("?");
            expect(core.diagram.angles?.top).not.toBe(core.answer);
            expect(core.diagram.angles?.top).not.toBe(`${core.answer}°`);
            const given = [...core.prompt.matchAll(/\$(\d+)\^\\circ\$/g)].map((match) => `${match[1]}°`);
            expect(given, core.prompt).toHaveLength(2);
            expect(given, core.prompt).toContain(core.diagram.angles?.left);
            expect(given, core.prompt).toContain(core.diagram.angles?.right);
          }
        }
        if (nodeId === "pythagorean-theorem") {
          expect(warm.prompt).toContain("hypotenuse");
          expect(hard.prompt).toContain("other leg");
          if (warm.diagram?.kind === "right-triangle") expect(warm.diagram.hypotenuse).toBe("?");
          if (hard.diagram?.kind === "right-triangle") expect(hard.diagram.opposite).toBe("?");
        }
        if (nodeId === "stats-probability") {
          expect(warm.prompt).toContain("mean");
          expect(hard.prompt).toContain("not");
          expect(hard.formatConstraint).toBe("simplified-fraction");
        }
        if (nodeId === "distance-midpoint") {
          expect(warm.prompt).toContain("distance");
          const points = [...warm.prompt.matchAll(/\((\d+), (\d+)\)/g)];
          expect(points).toHaveLength(2);
          expect(points[0]?.[2]).toBe(points[1]?.[2]);
          expect(hard.prompt).toContain("midpoint");
          expect(hard.answer).toMatch(/^\(\d+, \d+\)$/);
        }
        if (nodeId === "parallel-transversals") {
          expect(warm.prompt).toContain("corresponding");
          expect(hard.prompt).toContain("consecutive");
          if (warm.diagram?.kind === "transversal") expect(warm.diagram.ask).not.toBe(warm.diagram.given);
          if (hard.diagram?.kind === "transversal") expect(hard.diagram.ask).not.toBe(hard.diagram.given);
        }
        if (nodeId === "similar-triangles") {
          expect(warm.prompt).toContain("larger height");
          expect(hard.prompt).toContain("smaller height");
          if (warm.diagram?.kind === "similar") expect(warm.diagram.rightHeight).toBe("?");
          if (hard.diagram?.kind === "similar") expect(hard.diagram.leftHeight).toBe("?");
        }
        if (nodeId === "surface-area-volume") {
          expect(warm.prompt).toContain("cube");
          expect(warm.prompt).toContain("volume");
          expect(hard.prompt).toContain("height");
          if (hard.diagram?.kind === "prism") expect(hard.diagram.height).toBe("?");
        }
        if (nodeId === "right-triangle-trig") {
          expect(warm.prompt).toContain("\\sin");
          expect(warm.prompt).not.toContain("\\cos");
          expect(hard.prompt).toContain("\\cos");
          expect(hard.prompt).toContain("adjacent");
          if (hard.diagram?.kind === "right-triangle") expect(hard.diagram.adjacent).toBe("?");
        }
        if (nodeId === "factoring-quadratics") {
          expect(warm.answer).toMatch(/^\(x\+\d+\)\(x\+\d+\)$/);
          let mode = "";
          if (/^\(2x\+\d+\)\(x\+\d+\)$/.test(hard.answer)) mode = "non-monic";
          else if (/^\(x-\d+\)\(x\+\d+\)$/.test(hard.answer)) mode = "difference";
          else if (/^\d+\(\d+x\+\d+\)$/.test(hard.answer)) mode = "gcf";
          expect(mode, hard.answer).not.toBe("");
          factoringModes.add(mode);
          const swapped = (hard.acceptableAnswers ?? []).find((item) => item !== hard.answer);
          expect(swapped, hard.answer).toBeTruthy();
          expect(
            checkMathAnswer(swapped ?? "", hard.answer, hard.acceptableAnswers),
            `${hard.answer} ~ ${swapped}`,
          ).toBe(true);
          expect(hard.mistakePatterns?.length ?? 0, hard.answer).toBeGreaterThanOrEqual(1);
          for (const mistake of hard.mistakePatterns ?? []) {
            const equivalent = checkMathAnswer(mistake.answer, hard.answer, hard.acceptableAnswers);
            if (mistake.id === "left-unfactored") {
              expect(equivalent, mistake.answer).toBe(true);
              expect(
                checkMathAnswer(
                  mistake.answer,
                  hard.answer,
                  hard.acceptableAnswers,
                  hard.formatConstraint,
                ),
                mistake.answer,
              ).toBe(false);
            } else {
              expect(equivalent, `${mistake.answer} ~ ${hard.answer}`).toBe(false);
            }
          }
          if (hard.diagram?.kind === "rectangle") {
            expect(hard.diagram.wLabel).toBe("?");
            expect(hard.diagram.hLabel).toBe("?");
          }
        }
        if (nodeId === "polynomial-operations") {
          expect(warm.prompt.startsWith("Add")).toBe(true);
          expect(warm.prompt).not.toContain("x^2");
          expect(warm.patternId).toBe("poly-add");
          expect(warm.formatConstraint).toBeUndefined();
          expect(hard.prompt.startsWith("Expand")).toBe(true);
          expect(hard.prompt).toContain("2x");
          expect(hard.patternId).toBe("poly-expand-nonmonic");
          expect(hard.formatConstraint).toBe("expanded-polynomial");
          expect(describeExpectedFormat(hard)).toBe("Format: expanded polynomial");
          for (const problem of [generateProblem(nodeId, seed, 2), generateProblem(nodeId, seed)]) {
            if (problem.patternId === "poly-add") {
              expect(problem.formatConstraint, `${problem.patternId} seed ${seed}`).toBeUndefined();
            } else if (problem.patternId === "poly-difference-of-squares") {
              expect(problem.formatConstraint, `seed ${seed}`).toBe("factored-product");
            } else {
              expect(problem.patternId, `seed ${seed}`).toBe("poly-expand");
              expect(problem.formatConstraint, `seed ${seed}`).toBe("expanded-polynomial");
            }
          }
        } else {
          expect(warm.formatConstraint, nodeId).not.toBe("expanded-polynomial");
          expect(hard.formatConstraint, nodeId).not.toBe("expanded-polynomial");
        }
        if (nodeId === "quadratic-formula") {
          expect(warm.prompt).toContain("discriminant");
          expect(warm.prompt).not.toContain("2x^2");
          expect(warm.patternId).toBe("quadratic-discriminant");
          expect(hard.prompt).toContain("larger");
          expect(hard.prompt).toContain("2x^2");
          expect(hard.patternId).toBe("quadratic-larger-root");
        }
        if (nodeId === "derivatives-power-chain") {
          expect(warm.patternId).toBe("power-rule");
          expect(warm.prompt).toContain("\\dfrac{d}{dx}");
          expect(warm.prompt).not.toContain("f'");
          expect(hard.prompt).toContain("f'");
          expect(hard.graphPreset).toBeUndefined();
          derivativeModes.add(hard.patternId ?? "");
          if (hard.patternId === "chain-rule-point") {
            expect(hard.prompt).toContain("^3");
            const parsed = hard.prompt.match(/\(x\^2 \+ (\d+)\)\^3[\s\S]*f'\((\d+)\)/);
            expect(parsed, hard.prompt).toBeTruthy();
            const k = Number(parsed?.[1]);
            const at = Number(parsed?.[2]);
            const inside = at * at + k;
            expect(hard.answer).toBe(String(6 * at * inside * inside));
          } else if (hard.patternId === "product-rule-point") {
            const parsed = hard.prompt.match(/\(x\+(\d+)\)\(x\+(\d+)\)[\s\S]*f'\((\d+)\)/);
            expect(parsed, hard.prompt).toBeTruthy();
            const left = Number(parsed?.[1]);
            const right = Number(parsed?.[2]);
            const at = Number(parsed?.[3]);
            expect(hard.answer).toBe(String(2 * at + left + right));
          } else {
            expect(hard.patternId).toBe("quotient-rule-point");
            const parsed = hard.prompt.match(/\\dfrac\{x\+(\d+)\}\{x\+(\d+)\}[\s\S]*f'\((\d+)\)/);
            expect(parsed, hard.prompt).toBeTruthy();
            const left = Number(parsed?.[1]);
            const right = Number(parsed?.[2]);
            const at = Number(parsed?.[3]);
            expect(right).toBeGreaterThan(left);
            expect(fractionValue(hard.answer)).toBeCloseTo((right - left) / (at + right) ** 2, 8);
          }
        }
        if (nodeId === "limits-continuity") {
          expect(warm.patternId).toBe("limit-polynomial");
          expect(warm.prompt).toContain("\\lim");
          expect(warm.prompt).not.toContain("^");
          expect(hard.patternId).toBe("limit-difference-of-cubes");
          const target = hard.prompt.match(/\\lim_\{x \\to (\d+)\} \\dfrac\{x\^3 - (\d+)\}\{x - \1\}/);
          expect(target, hard.prompt).toBeTruthy();
          const a = Number(target?.[1]);
          expect(Number(target?.[2])).toBe(a ** 3);
          expect(hard.answer).toBe(String(3 * a * a));
          expect(hard.mistakePatterns?.map((item) => item.answer).sort()).toEqual(
            ["0", String(a * a), `3*${a}^2`].sort(),
          );
        }
        if (nodeId === "exponentials-logarithms") {
          expect(warm.patternId).toBe("exp-evaluate");
          expect(warm.prompt).toContain("\\cdot 2^{2}");
          expect(hard.patternId).toBe("exp-solve-shift");
          const shifted = hard.prompt.match(/2\^\{x\+1\} = 2\^\{(\d+)\}/);
          expect(shifted, hard.prompt).toBeTruthy();
          const k = Number(shifted?.[1]);
          expect(hard.answer).toBe(String(k - 1));
          expect(hard.mistakePatterns?.some((item) => item.answer === String(k))).toBe(true);
        }
        if (nodeId === "trig-identities-equations") {
          expect(warm.patternId).toBe("tangent-ratio");
          expect(warm.prompt).toContain("\\tan\\theta");
          expect(hard.patternId).toBe("double-angle-cosine");
          expect(hard.prompt).toContain("\\cos 2\\theta");
          const sine = hard.prompt.match(/\\sin\\theta = (\d+)\/(\d+)/);
          const cosine = hard.prompt.match(/\\cos\\theta = (\d+)\/(\d+)/);
          expect(sine, hard.prompt).toBeTruthy();
          expect(cosine, hard.prompt).toBeTruthy();
          const opp = Number(sine?.[1]);
          const hyp = Number(sine?.[2]);
          const adj = Number(cosine?.[1]);
          expect(Number(cosine?.[2])).toBe(hyp);
          const cosineValue = (adj * adj - opp * opp) / (hyp * hyp);
          const sineValue = (2 * opp * adj) / (hyp * hyp);
          expect(fractionValue(hard.answer)).toBeCloseTo(cosineValue);
          expect(
            hard.mistakePatterns?.some((item) => Math.abs(fractionValue(item.answer) - sineValue) < 1e-9),
          ).toBe(true);
        }
        if (nodeId === "derivative-applications") {
          expect(warm.patternId).toBe("vertex-x");
          expect(warm.prompt).toMatch(/x\^2 - \d+x/);
          expect(warm.prompt).not.toMatch(/\+ \d+/);
          expect(hard.patternId).toBe("vertex-max-value");
          const parsed = hard.prompt.match(/-x\^2 \+ (\d+)x \+ (\d+)/);
          expect(parsed, hard.prompt).toBeTruthy();
          const s = Number(parsed?.[1]);
          const c = Number(parsed?.[2]);
          expect(c).not.toBe(0);
          expect(hard.answer).toBe(String((s * s) / 4 + c));
          expect(hard.mistakePatterns?.some((item) => item.answer === String(s / 2))).toBe(true);
          expect(hard.mistakePatterns?.some((item) => item.answer === String((s * s) / 4))).toBe(true);
        }
        if (nodeId === "definite-integrals") {
          expect(warm.patternId).toBe("definite-power");
          expect(warm.prompt).toMatch(/\\int_\{0\}\^\{\d+\} x\\,dx/);
          expect(hard.diagram?.kind).toBe("integral-area");
          if (hard.diagram?.kind === "integral-area") expect(hard.diagram.power).toBeGreaterThan(0);
          integralModes.add(hard.patternId ?? "");
          if (hard.patternId === "u-sub-linear") {
            const integral = hard.prompt.match(/\\int_\{0\}\^\{([234])\} 2x\(x\^\{2\}\+1\)\\,dx/);
            expect(integral, hard.prompt).toBeTruthy();
            const upperBound = Number(integral?.[1]);
            const numer = (upperBound * upperBound + 1) ** 2 - 1;
            const expected = numer % 2 === 0 ? String(numer / 2) : `${numer}/2`;
            expect(hard.answer).toBe(expected);
            expect(hard.graphPreset).toEqual({ f: "2*x*(x^2+1)" });
            if (hard.diagram?.kind === "integral-area") {
              expect(hard.diagram).toMatchObject({ from: 0, to: upperBound, power: 1, coeff: 2 });
              expect(JSON.stringify(hard.diagram).includes(hard.answer)).toBe(false);
            }
          } else {
            expect(hard.patternId).toBe("definite-power-bounds");
            const integral = hard.prompt.match(/\\int_\{1\}\^\{(\d+)\} (\d+)x(?:\^\{(\d+)\})?\\,dx/);
            expect(integral, hard.prompt).toBeTruthy();
            const upperBound = Number(integral?.[1]);
            const coeff = Number(integral?.[2]);
            const power = integral?.[3] ? Number(integral[3]) : 1;
            expect(coeff).toBe(power + 1);
            const upper = upperBound ** (power + 1);
            expect(hard.answer).toBe(String(upper - 1));
            expect(hard.mistakePatterns?.map((item) => item.answer)).toEqual([
              `${upperBound}^${power + 1}-1`,
              String(upper),
            ]);
          }
        }
        if (nodeId === "graphing-lines") {
          expect(warm.patternId).toBe("graph-equation");
          expect(warm.answer).toMatch(/^(?:[2-9]\d*x|x) \+ [1-9]\d*$/);
          expect(warm.answer).not.toMatch(/1x/);
          expect(hard.patternId).toBe("graph-read-y");
          expect(hard.prompt).toContain("$x = 3$");
          const points = [...hard.prompt.matchAll(/\((\d+), (\d+)\)/g)];
          expect(points.length).toBeGreaterThanOrEqual(2);
          expect(Number(points[1]?.[2])).toBeLessThan(Number(points[0]?.[2]));
        }
        if (nodeId === "graphing-systems") {
          expect(warm.patternId).toBe("graph-intersection");
          expect(hard.patternId).toBe("graph-intersection");
          expect(warm.prompt).toContain("2x");
          expect(warm.prompt).not.toContain("-x");
          expect(hard.prompt).toContain("2x");
          expect(hard.prompt).toContain("-x");
        }
        if (nodeId === "rational-radical-expressions") {
          expect(warm.patternId).toBe("radical-perfect-square");
          expect(warm.diagram).toBeUndefined();
          const root = warm.prompt.match(/Simplify \$\\sqrt\{(\d+)\}\$ to a whole number\./);
          expect(root, warm.prompt).toBeTruthy();
          const inside = Number(root?.[1]);
          const radical = Math.sqrt(inside);
          expect(Number.isInteger(radical)).toBe(true);
          expect(warm.answer).toBe(String(radical));
          expect(hard.patternId).toBe("rational-square-cancel");
          expect(hard.diagram).toBeUndefined();
          const cancel = hard.prompt.match(/\\dfrac\{\(x \+ (\d+)\)\^\{2\}\}\{x \+ \1\}/);
          expect(cancel, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(`x + ${cancel?.[1]}`);
        }
        if (nodeId === "complex-numbers") {
          expect(warm.patternId).toBe("complex-scale");
          expect(warm.diagram).toBeUndefined();
          const scaled = warm.prompt.match(/\$(\d+)\((\d+) \+ (\d+)i\)\$/);
          expect(scaled, warm.prompt).toBeTruthy();
          const factor = Number(scaled?.[1]);
          const real = Number(scaled?.[2]);
          const imag = Number(scaled?.[3]);
          expect(warm.answer).toBe(`${factor * real} + ${factor * imag}i`);
          expect(hard.patternId).toBe("complex-conjugate-product");
          expect(hard.diagram).toBeUndefined();
          const conjugate = hard.prompt.match(/\$\((\d+) \+ (\d+)i\)\((\d+) - (\d+)i\)\$/);
          expect(conjugate, hard.prompt).toBeTruthy();
          expect(conjugate?.[1]).toBe(conjugate?.[3]);
          expect(conjugate?.[2]).toBe(conjugate?.[4]);
          const left = Number(conjugate?.[1]);
          const right = Number(conjugate?.[2]);
          expect(hard.answer).toBe(String(left * left + right * right));
        }
        if (nodeId === "sequences-series") {
          expect(warm.patternId).toBe("arithmetic-next");
          expect(warm.diagram).toBeUndefined();
          expect(warm.prompt).toContain("next term");
          const next = warm.prompt.match(/starts at \$(\d+)\$ and adds \$(\d+)\$/);
          expect(next, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(String(Number(next?.[1]) + Number(next?.[2])));
          expect(hard.patternId).toBe("geometric-sum");
          expect(hard.diagram).toBeUndefined();
          expect(hard.prompt).toContain("sum");
          const series = hard.prompt.match(
            /starts at \$(\d+)\$ and multiplies by \$2\$ each step\. What is the sum of the first \$(\d+)\$ terms\?/,
          );
          expect(series, hard.prompt).toBeTruthy();
          const start = Number(series?.[1]);
          const count = Number(series?.[2]);
          expect(hard.answer).toBe(String(start * (2 ** count - 1)));
        }
        if (nodeId === "unit-circle-radians") {
          expect(warm.patternId).toBe("straight-angle-radians");
          expectHiddenUnitCircle(warm);
          const warmDeg = warm.prompt.match(/\$(\d+)\^\\circ\$/);
          expect(warmDeg?.[1] === "180" || warmDeg?.[1] === "360", warm.prompt).toBe(true);
          expect(warm.answer).toBe(warmDeg?.[1] === "180" ? "pi" : "2pi");
          expect(hard.patternId).toBe("obtuse-radians");
          expectHiddenUnitCircle(hard);
          const hardDeg = hard.prompt.match(/\$(\d+)\^\\circ\$/);
          const radians: Record<string, string> = {
            "150": "5pi/6",
            "210": "7pi/6",
            "300": "5pi/3",
            "330": "11pi/6",
          };
          expect(radians[hardDeg?.[1] ?? ""], hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(radians[hardDeg?.[1] ?? ""]);
        }
        if (nodeId === "function-composition-inverses") {
          expect(warm.patternId).toBe("compose-shifts");
          expect(warm.diagram).toBeUndefined();
          expect(warm.prompt).toContain("f(g(x))");
          const shifts = [...warm.prompt.matchAll(/(?<!\d)x \+ (\d+)/g)];
          expect(shifts, warm.prompt).toHaveLength(2);
          const total = Number(shifts[0]?.[1]) + Number(shifts[1]?.[1]);
          expect(warm.answer).toBe(`x + ${total}`);
          expect(warm.prompt).not.toMatch(/1x/);
          expect(checkMathAnswer(`1x + ${total}`, warm.answer, warm.acceptableAnswers)).toBe(true);
          expect(hard.patternId).toBe("compose-twice");
          expect(hard.diagram).toBeUndefined();
          expect(hard.prompt).toContain("f(f(x))");
          const rule = hard.prompt.match(/f\(x\) = (\d+)x \+ (\d+)/);
          expect(rule, hard.prompt).toBeTruthy();
          const slope = Number(rule?.[1]);
          const intercept = Number(rule?.[2]);
          expect(hard.answer).toBe(`${slope * slope}x + ${slope * intercept + intercept}`);
        }
        if (nodeId === "vectors-polar-intro") {
          expect(warm.patternId).toBe("vector-scale");
          expectSafeVector(warm);
          const scaled = warm.prompt.match(/\\langle (\d+), (\d+) \\rangle\$ by the scalar \$(\d+)\$/);
          expect(scaled, warm.prompt).toBeTruthy();
          const x = Number(scaled?.[1]);
          const y = Number(scaled?.[2]);
          const scalar = Number(scaled?.[3]);
          expect(warm.answer).toBe(`(${scalar * x}, ${scalar * y})`);
          expect(hard.patternId).toBe("vector-sum-length");
          expectSafeVector(hard);
          const legs = hard.prompt.match(/\\langle (\d+), 0 \\rangle \+ \\langle 0, (\d+) \\rangle/);
          expect(legs, hard.prompt).toBeTruthy();
          const legX = Number(legs?.[1]);
          const legY = Number(legs?.[2]);
          expect(hard.answer).toBe(String(Math.hypot(legX, legY)));
        }
        if (nodeId === "matrix-operations") {
          expect(warm.patternId).toBe("matrix-add-11");
          expect(warm.diagram).toBeUndefined();
          expect(warm.prompt).toContain("(1,1)");
          const added = [
            ...warm.prompt.matchAll(/\\begin\{pmatrix\} (-?\d+) & (-?\d+) \\\\ (-?\d+) & (-?\d+) \\end\{pmatrix\}/g),
          ];
          expect(added, warm.prompt).toHaveLength(2);
          expect(warm.answer).toBe(String(Number(added[0]?.[1]) + Number(added[1]?.[1])));
          expect(hard.patternId).toBe("matrix-product-trace");
          expect(hard.diagram).toBeUndefined();
          expect(hard.prompt).toContain("trace");
          const factors = [
            ...hard.prompt.matchAll(/\\begin\{pmatrix\} (-?\d+) & (-?\d+) \\\\ (-?\d+) & (-?\d+) \\end\{pmatrix\}/g),
          ];
          expect(factors, hard.prompt).toHaveLength(2);
          const a = Number(factors[0]?.[1]);
          const b = Number(factors[0]?.[2]);
          const c = Number(factors[0]?.[3]);
          const d = Number(factors[0]?.[4]);
          const e = Number(factors[1]?.[1]);
          const f = Number(factors[1]?.[2]);
          const g = Number(factors[1]?.[3]);
          const h = Number(factors[1]?.[4]);
          expect(hard.answer).toBe(String(a * e + b * g + c * f + d * h));
        }
        if (nodeId === "determinants-inverses") {
          expect(warm.patternId).toBe("determinant-diagonal");
          expect(warm.diagram).toBeUndefined();
          const diagonal = warm.prompt.match(/\\begin\{pmatrix\} (\d+) & 0 \\\\ 0 & (\d+) \\end\{pmatrix\}/);
          expect(diagonal, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(String(Number(diagonal?.[1]) * Number(diagonal?.[2])));
          expect(hard.patternId).toBe("determinant-squared");
          expect(hard.diagram).toBeUndefined();
          expect(hard.prompt).toContain("\\det(A^{2})");
          const matrix = hard.prompt.match(
            /\\begin\{pmatrix\} (-?\d+) & (-?\d+) \\\\ (-?\d+) & (-?\d+) \\end\{pmatrix\}/,
          );
          expect(matrix, hard.prompt).toBeTruthy();
          const det =
            Number(matrix?.[1]) * Number(matrix?.[4]) - Number(matrix?.[2]) * Number(matrix?.[3]);
          expect(hard.answer).toBe(String(det * det));
        }
        if (nodeId === "eigenvalues-transformations") {
          expect(warm.patternId).toBe("scalar-eigenvalue");
          expectSafeVector(warm);
          const scalar = warm.prompt.match(/\\begin\{pmatrix\} (\d+) & 0 \\\\ 0 & \1 \\end\{pmatrix\}/);
          expect(scalar, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(scalar?.[1]);
          expect(hard.patternId).toBe("eigenvalue-product");
          expectSafeVector(hard);
          expect(hard.prompt).toContain("product");
          const triangle = hard.prompt.match(
            /\\begin\{pmatrix\} (\d+) & (\d+) \\\\ 0 & (\d+) \\end\{pmatrix\}/,
          );
          expect(triangle, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(String(Number(triangle?.[1]) * Number(triangle?.[3])));
        }
      }
    }
    expect(triangleAreaFigures).toBeGreaterThan(0);
    expect([...factoringModes].sort()).toEqual(["difference", "gcf", "non-monic"]);
    expect([...derivativeModes].sort()).toEqual([
      "chain-rule-point",
      "product-rule-point",
      "quotient-rule-point",
    ]);
    expect([...integralModes].sort()).toEqual(["definite-power-bounds", "u-sub-linear"]);
  });

  it("emits a non-spoiling graph preset only for allowlisted patterns", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of [1, 2, 3] as const) {
        for (let s = 1; s <= 25; s++) {
          const seed = s * 1013 + node.id.length * 37;
          const problem = generateProblem(node.id, seed, level);
          const label = `${node.id} d${level} ${problem.patternId}`;
          if (!GRAPH_PRESET_PATTERNS.has(problem.patternId ?? "")) {
            expect(problem.graphPreset, label).toBeUndefined();
            continue;
          }
          const preset = problem.graphPreset;
          expect(preset, label).toBeTruthy();
          expect(preset?.f, label).toMatch(GRAPH_PRESET_SYNTAX);
          expect(preset?.f.length, label).toBeGreaterThan(0);
          expect(sampleFunction(preset?.f ?? "", GRAPH_SAMPLE).ok, label).toBe(true);
          expect(presetRevealsAnswer(preset?.f ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
            false,
          );
          if (problem.patternId === "graph-intersection") {
            expect(preset?.g, label).toMatch(GRAPH_PRESET_SYNTAX);
            expect(sampleFunction(preset?.g ?? "", GRAPH_SAMPLE).ok, label).toBe(true);
            expect(
              presetRevealsAnswer(preset?.g ?? "", problem.answer, problem.acceptableAnswers),
              label,
            ).toBe(false);
          } else {
            expect(preset?.g, label).toBeUndefined();
          }
          if (problem.patternId === "exp-solve") expect(preset?.f).toBe("2^x");
          if (problem.patternId === "exp-solve-shift") expect(preset?.f).toBe("2^(x+1)");
          if (problem.patternId === "definite-power" || problem.patternId === "definite-power-bounds") {
            expect(preset?.f, label).toMatch(/^\d*x(\^\d+)?$/);
          }
          if (problem.patternId === "u-sub-linear") {
            expect(preset?.f, label).toBe("2*x*(x^2+1)");
            expect(preset?.g, label).toBeUndefined();
          }
          if (problem.patternId === "power-rule" || problem.patternId === "quadratic-discriminant") {
            expect(preset?.f, label).toMatch(/x/);
            expect(preset?.f, label).not.toBe(problem.answer);
          }
        }
      }
    }
  }, 20_000);

  it("forces a canceled difference quotient without touching the unfiltered derivative pools", () => {
    const legacy = [
      {
        seed: 1,
        patternId: "power-rule-at-point",
        prompt: "If $f(x) = x^{3}$, what is $f'(3)$?",
        answer: "27",
      },
      {
        seed: 17,
        patternId: "chain-rule-point",
        prompt: "If $f(x) = (x^2 + 3)^2$, what is $f'(1)$?",
        answer: "16",
      },
      {
        seed: 42,
        patternId: "power-rule-at-point",
        prompt: "If $f(x) = 2x^{4}$, what is $f'(3)$?",
        answer: "216",
      },
    ] as const;

    for (const row of legacy) {
      const omitted = generateProblem("derivatives-power-chain", row.seed);
      expect(omitted.patternId).toBe(row.patternId);
      expect(omitted.prompt).toBe(row.prompt);
      expect(omitted.answer).toBe(row.answer);
      expect(omitted.formatConstraint).toBe("evaluated-integer");
      expect(omitted).not.toHaveProperty("difficulty");

      const warm = generateProblem("derivatives-power-chain", row.seed, 1);
      expect(warm.patternId).toBe("power-rule");
      expect(warm.formatConstraint).toBeUndefined();
      expect(warm.prompt).toContain("\\dfrac{d}{dx}");
      expect(warm.patternId).not.toBe("difference-quotient");

      const hard = generateProblem("derivatives-power-chain", row.seed, 3);
      expect(hard.patternId).not.toBe("difference-quotient");
      expect(["chain-rule-point", "product-rule-point", "quotient-rule-point"]).toContain(
        hard.patternId,
      );
      expect(hard.formatConstraint).toBe(
        hard.patternId === "quotient-rule-point" ? undefined : "evaluated-integer",
      );
    }

    const families = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 16; seed += 1) {
        const problem = generateProblem(
          "derivatives-power-chain",
          seed,
          level,
          "difference-quotient",
        );
        expect(problem.id).toBe(`derivatives-power-chain-d${level}-${seed.toString(36)}`);
        expect(problem.difficulty).toBe(level);
        expect(problem.patternId).toBe("difference-quotient");
        expect(problem.formatConstraint).toBe("canceled-quotient");
        expect(problem.graphPreset).toBeUndefined();
        expect(problem.diagram).toBeUndefined();
        expect(describeExpectedFormat(problem)).toBe("Format: canceled quotient");
        expect(problem.steps.length).toBeGreaterThanOrEqual(4);
        expect(problem.steps.join(" ")).toMatch(/Expand/);
        expect(problem.steps.join(" ")).toMatch(/Subtract/);
        expect(problem.steps.join(" ")).toMatch(/[Cc]ancel/);
        expectCleanMath(problem.prompt);
        expectCleanMath(problem.hint);
        for (const step of problem.steps) expectCleanMath(step);
        expect(new Set(problem.choices).size).toBe(4);
        expect(problem.choices).toContain(problem.answer);

        if (problem.prompt.includes("x^2")) {
          families.add("quadratic");
          const coeff = problem.prompt.match(/x\^2(?: \+ (\d+)x)?/);
          expect(coeff, problem.prompt).toBeTruthy();
          const b = coeff?.[1] ? Number(coeff[1]) : 0;
          expect(b).toBeGreaterThanOrEqual(0);
          expect(b).toBeLessThanOrEqual(5);
          const answer = b === 0 ? "2x + h" : `2x + h + ${b}`;
          const dropped = b === 0 ? "2x" : `2x + ${b}`;
          const undivided = b === 0 ? "2xh + h^2" : `2xh + h^2 + ${b}h`;
          expect(problem.answer).toBe(answer);
          expect(problem.mistakePatterns?.map((item) => item.answer)).toEqual([
            "0",
            dropped,
            undivided,
          ]);
        } else {
          families.add("linear");
          const parsed = problem.prompt.match(/f\(x\) = (\d+)x \+ (\d+)/);
          expect(parsed, problem.prompt).toBeTruthy();
          const m = Number(parsed?.[1]);
          const b = Number(parsed?.[2]);
          expect(m).toBeGreaterThanOrEqual(2);
          expect(m).toBeLessThanOrEqual(6);
          expect(b).toBeGreaterThanOrEqual(1);
          expect(b).toBeLessThanOrEqual(8);
          expect(problem.answer).toBe(String(m));
          expect(problem.mistakePatterns?.map((item) => item.answer)).toEqual([
            "0",
            `${m}h`,
            `${m}x + ${b}`,
          ]);
        }

        for (const mistake of problem.mistakePatterns ?? []) {
          expect(mistake.diagnosis.length).toBeGreaterThan(40);
          expect(
            checkMathAnswer(
              mistake.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
          ).toBe(false);
          expectCleanMath(mistake.diagnosis);
        }
      }
    }
    expect([...families].sort()).toEqual(["linear", "quadratic"]);
  });

  it("forces a canceled limit without touching the unfiltered limits pools", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const omitted = generateProblem("limits-continuity", seed, level);
        expect(omitted.patternId, `d${level} seed ${seed}`).not.toBe("canceled-limit");
        expect(omitted.formatConstraint).not.toBe("canceled-quotient");
      }
    }

    const seen = new Set<number>();
    for (let seed = 1; seed <= 24; seed += 1) {
      const problem = generateProblem("limits-continuity", seed, 1, "canceled-limit");
      expect(problem.id).toBe(`limits-continuity-d1-${seed.toString(36)}`);
      expect(problem.difficulty).toBe(1);
      expect(problem.patternId).toBe("canceled-limit");
      expect(problem.formatConstraint).toBe("canceled-quotient");
      expect(problem.graphPreset).toBeUndefined();
      expect(describeExpectedFormat(problem)).toBe("Format: canceled quotient");

      const parsed = problem.prompt.match(
        /Evaluate \$\\lim_\{x \\to (\d+)\} \\dfrac\{x\^2 - (\d+)\}\{x - \1\}\$ as an integer, with no fraction remaining\./,
      );
      expect(parsed, problem.prompt).toBeTruthy();
      const a = Number(parsed?.[1]);
      expect(a).toBeGreaterThanOrEqual(3);
      expect(a).toBeLessThanOrEqual(8);
      expect(Number(parsed?.[2])).toBe(a * a);
      expect(problem.answer).toBe(String(2 * a));
      expect(problem.acceptableAnswers).toEqual([String(2 * a)]);
      seen.add(a);

      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "limit-plugged-hole",
        "limit-stopped-at-factor",
        "limit-reported-the-input",
      ]);
      expect(problem.mistakePatterns?.map((item) => item.answer)).toEqual([
        "0",
        `x + ${a}`,
        String(a),
      ]);
      expect(new Set(problem.choices)).toEqual(
        new Set([String(2 * a), "0", `x + ${a}`, String(a)]),
      );
      expect(problem.steps).toHaveLength(3);
      expect(problem.steps.join(" ")).toMatch(/\(x - \d+\)\(x \+ \d+\)/);
      expect(problem.steps.join(" ")).toMatch(/Cancel/);
      expect(problem.steps.join(" ")).toMatch(/Substitute/);
      expectCleanMath(problem.prompt);
      expectCleanMath(problem.hint);
      for (const step of problem.steps) expectCleanMath(step);

      const slips = problem.mistakePatterns ?? [];
      for (const mistake of slips) {
        expect(mistake.diagnosis.length).toBeGreaterThan(40);
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        expectCleanMath(mistake.diagnosis);
      }
      for (let left = 0; left < slips.length; left += 1) {
        for (let right = left + 1; right < slips.length; right += 1) {
          expect(checkMathAnswer(slips[left]!.answer, slips[right]!.answer)).toBe(false);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("forces both FTC bounds without touching the unfiltered integral pools", () => {
    for (const level of [undefined, 1, 2, 3] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const omitted =
          level === undefined
            ? generateProblem("definite-integrals", seed)
            : generateProblem("definite-integrals", seed, level);
        expect(omitted.patternId, `d${level ?? "omitted"} seed ${seed}`).not.toBe("ftc-both-bounds");
        expect(omitted.formatConstraint).not.toBe("canceled-quotient");
      }
    }

    const prompts = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 16; seed += 1) {
        const problem = generateProblem("definite-integrals", seed, level, "ftc-both-bounds");
        expect(problem.id).toBe(`definite-integrals-d${level}-${seed.toString(36)}`);
        expect(problem.difficulty).toBe(level);
        expect(problem.patternId).toBe("ftc-both-bounds");
        expect(problem.formatConstraint).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
        prompts.add(problem.prompt);

        const parsed = problem.prompt.match(
          /Evaluate \$\\int_\{(\d+)\}\^\{(\d+)\} (\d+)x(?:\^(\d+))?\\,dx\$ as an integer, with no fraction remaining\./,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const a = Number(parsed?.[1]);
        const b = Number(parsed?.[2]);
        const coeff = Number(parsed?.[3]);
        const n = parsed?.[4] ? Number(parsed[4]) : 1;
        expect(a).toBeGreaterThan(0);
        expect(b).toBeGreaterThan(a);
        expect(coeff).toBe(n + 1);
        expect(coeff * b ** n).not.toBe(b ** (n + 1));
        const upperVal = b ** (n + 1);
        const lowerVal = a ** (n + 1);
        const answerNum = upperVal - lowerVal;
        const evalIntegrand = coeff * b ** n;
        expect(problem.answer).toBe(String(answerNum));
        expect(problem.acceptableAnswers).toEqual([String(answerNum)]);

        const monomial = n > 1 ? `${coeff}x^${n}` : `${coeff}x`;
        expect(problem.graphPreset).toEqual({ f: monomial });
        expect(problem.graphPreset?.f).toMatch(/^\d*x(\^\d+)?$/);
        expect(problem.graphPreset?.g).toBeUndefined();

        expect(problem.diagram).toEqual({
          kind: "integral-area",
          from: a,
          to: b,
          power: n,
          coeff,
        });
        expect(JSON.stringify(problem.diagram).includes(`"${problem.answer}"`)).toBe(false);
        expect(JSON.stringify(problem.diagram).includes(problem.answer)).toBe(false);

        expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
          "expression-left-unevaluated",
          "integral-upper-only",
          "integral-reversed-bounds",
          "integral-evaluated-integrand",
        ]);
        expect(problem.mistakePatterns?.map((item) => item.answer)).toEqual([
          `${b}^${n + 1}-${a}^${n + 1}`,
          String(upperVal),
          String(lowerVal - upperVal),
          String(evalIntegrand),
        ]);
        expect(new Set(problem.choices).size).toBe(4);
        expect(new Set(problem.choices)).toEqual(
          new Set([String(answerNum), String(upperVal), String(lowerVal - upperVal), String(evalIntegrand)]),
        );
        expect(problem.steps).toHaveLength(3);
        expect(problem.steps.join(" ")).toMatch(/antiderivative/i);
        expect(problem.steps.join(" ")).toMatch(/subtract/i);
        expect(problem.steps.join(" ")).toContain(n === 1 ? "x^2" : "x^3");
        expectCleanMath(problem.prompt);
        expectCleanMath(problem.hint);
        for (const step of problem.steps) expectCleanMath(step);

        expect(
          checkMathAnswer(
            problem.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(true);
        expect(
          checkMathAnswer("8/1", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        ).toBe(false);
        expect(
          checkMathAnswer(
            "\\frac{8}{1}",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        expect(
          checkMathAnswer(
            `${problem.answer}/1`,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        expect(
          checkMathAnswer(
            `\\frac{${problem.answer}}{1}`,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);

        const slips = problem.mistakePatterns ?? [];
        const unevaluated = slips[0];
        const integerSlips = slips.slice(1);
        expect(unevaluated?.id).toBe("expression-left-unevaluated");
        expect(unevaluated?.diagnosis ?? "").not.toMatch(/\d/);
        expect(unevaluated?.diagnosis ?? "").not.toContain(problem.answer);
        expect(unevaluated?.diagnosis ?? "").toMatch(/unevaluated expression/);
        expectCleanMath(unevaluated?.diagnosis ?? "");
        expect(
          checkMathAnswer(
            unevaluated?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
          ),
        ).toBe(true);
        expect(
          checkMathAnswer(
            unevaluated?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        for (const integer of integerSlips) {
          expect(checkMathAnswer(unevaluated?.answer ?? "", integer.answer)).toBe(false);
        }
        const integerValues = [problem.answer, ...integerSlips.map((item) => item.answer)];
        expect(new Set(integerValues).size).toBe(4);
        expect(new Set([problem.answer, ...slips.map((item) => item.answer)]).size).toBe(5);
        for (const mistake of slips) {
          expect(mistake.diagnosis.length).toBeGreaterThan(40);
          expect(
            checkMathAnswer(
              mistake.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
          ).toBe(false);
          expectCleanMath(mistake.diagnosis);
        }
        for (let left = 0; left < integerValues.length; left += 1) {
          for (let right = left + 1; right < integerValues.length; right += 1) {
            expect(checkMathAnswer(integerValues[left]!, integerValues[right]!)).toBe(false);
            expect(checkMathAnswer(integerValues[right]!, integerValues[left]!)).toBe(false);
          }
        }
      }
    }
    expect(prompts.size).toBeGreaterThanOrEqual(2);
  });

  it("forces an interval extremum without touching the unfiltered derivative-applications pools", () => {
    for (const level of [undefined, 1, 2, 3] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const omitted =
          level === undefined
            ? generateProblem("derivative-applications", seed)
            : generateProblem("derivative-applications", seed, level);
        expect(omitted.patternId, `d${level ?? "omitted"} seed ${seed}`).not.toBe("interval-extremum");
        expect(omitted.formatConstraint, `d${level ?? "omitted"} seed ${seed}`).toBe("evaluated-integer");
        expect(omitted.formatConstraint).not.toBe("canceled-quotient");
        if (level === 1) expect(omitted.patternId).toBe("vertex-x");
      }
    }

    const asks = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 16; seed += 1) {
        const problem = generateProblem("derivative-applications", seed, level, "interval-extremum");
        expect(problem.id).toBe(`derivative-applications-d${level}-${seed.toString(36)}`);
        expect(problem.difficulty).toBe(level);
        expect(problem.patternId).toBe("interval-extremum");
        expect(problem.formatConstraint).toBe("evaluated-integer");
        expect(problem.graphPreset).toBeUndefined();
        expect(problem.diagram).toBeUndefined();
        expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");

        const parsed = problem.prompt.match(
          /Find the absolute \$\\text\{(maximum|minimum)\}\$ value of \$f\(x\) = x\^2 - (\d+)x \+ (\d+)\$ on the closed interval \$\[0, (\d+)\]\$ as an integer, with no fraction remaining\./,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const ask = parsed?.[1];
        const s = Number(parsed?.[2]);
        const c = Number(parsed?.[3]);
        const right = Number(parsed?.[4]);
        expect(ask === "maximum" || ask === "minimum").toBe(true);
        asks.add(ask ?? "");
        expect([4, 6, 8, 10]).toContain(s);
        expect(c).toBe((s * s) / 4 + s / 2 + 1);
        expect(right).toBe(s + 1);
        const criticalX = s / 2;
        const criticalVal = s / 2 + 1;
        const leftVal = c;
        const rightVal = right * right - s * right + c;
        expect(criticalX).toBeLessThan(criticalVal);
        expect(criticalVal).toBeLessThan(leftVal);
        expect(leftVal).toBeLessThan(rightVal);
        const answerNum = ask === "maximum" ? rightVal : criticalVal;
        const otherExtreme = ask === "maximum" ? criticalVal : rightVal;
        expect(problem.answer).toBe(String(answerNum));
        expect(problem.acceptableAnswers).toEqual([String(answerNum)]);

        const unevaluatedAnswer = ask === "maximum" ? `${right}^2-${s}*${right}+${c}` : `${s}/2+1`;
        expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
          "expression-left-unevaluated",
          "reported-critical-x",
          "reported-the-other-extreme",
          "reported-left-endpoint",
        ]);
        expect(problem.mistakePatterns?.map((item) => item.answer)).toEqual([
          unevaluatedAnswer,
          String(criticalX),
          String(otherExtreme),
          String(leftVal),
        ]);
        expect(problem.mistakePatterns?.[1]?.diagnosis).toMatch(/where the extremum happens/);
        expect(problem.mistakePatterns?.[1]?.diagnosis).toMatch(/both endpoints/);
        if (ask === "maximum") {
          expect(problem.mistakePatterns?.[2]?.diagnosis).toMatch(/low point/);
          expect(problem.mistakePatterns?.[2]?.diagnosis).toMatch(/higher endpoint/);
        } else {
          expect(problem.mistakePatterns?.[2]?.diagnosis).toMatch(/endpoint exceeds/);
          expect(problem.mistakePatterns?.[2]?.diagnosis).toMatch(/upward parabola/);
          expect(problem.mistakePatterns?.[2]?.diagnosis).toMatch(/minimum/);
        }
        expect(problem.mistakePatterns?.[3]?.diagnosis).toMatch(/x = 0/);
        expect(problem.mistakePatterns?.[3]?.diagnosis).toMatch(/neither extreme/);
        expect(new Set(problem.choices).size).toBe(4);
        expect(new Set(problem.choices)).toEqual(
          new Set([String(answerNum), String(criticalX), String(otherExtreme), String(leftVal)]),
        );
        expect(problem.steps).toHaveLength(3);
        expect(problem.hint).toContain(`2x - ${s} = 0`);
        expect(problem.hint).toContain("f(0)");
        expect(problem.hint).toContain(`f(${criticalX})`);
        expect(problem.hint).toContain(`f(${right})`);
        expect(problem.steps[0]).toContain(`2x - ${s} = 0`);
        expect(problem.steps[1]).toContain(`f(0) = ${leftVal}`);
        expect(problem.steps[1]).toContain(`f(${criticalX}) = ${criticalVal}`);
        expect(problem.steps[1]).toContain(`f(${right}) = ${rightVal}`);
        expect(problem.steps[2]).toContain(ask);
        expect(problem.steps[2]).toContain(String(answerNum));
        expectCleanMath(problem.prompt);
        expectCleanMath(problem.hint);
        for (const step of problem.steps) expectCleanMath(step);

        expect(
          checkMathAnswer(
            problem.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(true);
        expect(
          checkMathAnswer(
            `${problem.answer}/1`,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        expect(
          checkMathAnswer(
            `\\frac{${problem.answer}}{1}`,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);

        const slips = problem.mistakePatterns ?? [];
        const unevaluated = slips[0];
        const integerSlips = slips.slice(1);
        expect(unevaluated?.id).toBe("expression-left-unevaluated");
        expect(unevaluated?.diagnosis ?? "").not.toMatch(/\d/);
        expect(unevaluated?.diagnosis ?? "").not.toContain(problem.answer);
        expect(unevaluated?.diagnosis ?? "").toMatch(/unevaluated expression/);
        expectCleanMath(unevaluated?.diagnosis ?? "");
        expect(
          checkMathAnswer(
            unevaluated?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
          ),
        ).toBe(true);
        expect(
          checkMathAnswer(
            unevaluated?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        for (const integer of integerSlips) {
          expect(checkMathAnswer(unevaluated?.answer ?? "", integer.answer)).toBe(false);
        }
        const integerValues = [problem.answer, ...integerSlips.map((item) => item.answer)];
        expect(new Set(integerValues).size).toBe(4);
        expect(new Set([problem.answer, ...slips.map((item) => item.answer)]).size).toBe(5);
        for (const mistake of slips) {
          expect(mistake.diagnosis.length).toBeGreaterThan(40);
          expect(
            checkMathAnswer(
              mistake.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
          ).toBe(false);
          expectCleanMath(mistake.diagnosis);
        }
        for (let left = 0; left < integerValues.length; left += 1) {
          for (let right = left + 1; right < integerValues.length; right += 1) {
            expect(checkMathAnswer(integerValues[left]!, integerValues[right]!)).toBe(false);
            expect(checkMathAnswer(integerValues[right]!, integerValues[left]!)).toBe(false);
          }
        }
      }
    }
    expect([...asks].sort()).toEqual(["maximum", "minimum"]);
  });

  it("requires an evaluated integer on every unfiltered derivative-applications builder", () => {
    const levels = [1, 2, 3, undefined] as const;
    const seen = new Set<string>();
    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("derivative-applications", seed, level);
        const label = `derivative-applications d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("vertex-x");
        else if (level === 3) expect(problem.patternId, label).toBe("vertex-max-value");
        else expect(["vertex-x", "vertex-max-value"], label).toContain(problem.patternId);
        seen.add(problem.patternId ?? "");
        expect(problem.patternId, label).not.toBe("interval-extremum");
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 19000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
    expect([...seen].sort()).toEqual(["vertex-max-value", "vertex-x"]);
  }, 20_000);

  it("requires a canceled quotient on rational cancel, product, and square cancel", () => {
    const nodeId = "rational-radical-expressions";

    for (let seed = 1; seed <= 12; seed += 1) {
      const perfect = generateProblem(nodeId, seed, 1);
      expect(perfect.patternId).toBe("radical-perfect-square");
      expect(perfect.formatConstraint).toBe("evaluated-integer");

      const radical = generateProblem(nodeId, seed, 2, "radical-simplify");
      expect(radical.patternId).toBe("radical-simplify");
      expect(radical.formatConstraint).toBe("simplified-radical");
      expect(describeExpectedFormat(radical)).toBe("Format: simplified radical");
      expect(radical.mistakePatterns?.some((item) => item.id === "rational-left-uncanceled")).toBe(
        false,
      );

      const cancel = generateProblem(nodeId, seed, 2, "rational-cancel");
      expect(cancel.patternId).toBe("rational-cancel");
      expect(cancel.formatConstraint).toBe("canceled-quotient");
      expect(describeExpectedFormat(cancel)).toBe("Format: canceled quotient");
      const p = Number(cancel.answer.replace(/^x \+ /, ""));
      expect(p).toBeGreaterThanOrEqual(2);
      const uncanceled = cancel.mistakePatterns?.find((item) => item.id === "rational-left-uncanceled");
      expect(uncanceled?.answer).toBe(`(x^2 - ${p * p})/(x - ${p})`);
      expect(uncanceled?.diagnosis).toMatch(/shared factor/);
      expect(uncanceled?.diagnosis).toContain(`$x - ${p}$`);
      expect(uncanceled?.diagnosis).toContain("denominator of $1$");
      expect(checkMathAnswer(uncanceled?.answer ?? "", cancel.answer, cancel.acceptableAnswers)).toBe(
        true,
      );
      expect(
        checkMathAnswer(
          uncanceled?.answer ?? "",
          cancel.answer,
          cancel.acceptableAnswers,
          cancel.formatConstraint,
        ),
      ).toBe(false);
      expectCleanMath(uncanceled?.diagnosis ?? "");

      const product = generateProblem(nodeId, seed, 2, "rational-product");
      expect(product.patternId).toBe("rational-product");
      expect(product.formatConstraint).toBe("canceled-quotient");
      const productSlip = product.mistakePatterns?.find((item) => item.id === "rational-left-uncanceled");
      const factors = product.prompt.match(/\\dfrac\{(\d+)x\}\{(\d+)\} \\cdot \\dfrac\{(\d+)\}\{x\}/);
      expect(factors, product.prompt).toBeTruthy();
      const a = Number(factors?.[1]);
      const b = Number(factors?.[2]);
      const numerator = Number(factors?.[3]);
      expect(product.answer).toBe(String((a * numerator) / b));
      expect(productSlip?.answer).toBe(`(${a}x/${b})*(${numerator}/x)`);
      expect(productSlip?.diagnosis).toMatch(/shared factors/);
      expect(productSlip?.diagnosis).toContain("$x$");
      expect(productSlip?.diagnosis).toContain(`$${b}$`);
      expect(productSlip?.diagnosis).toMatch(/simplified integer/);
      expect(productSlip?.diagnosis).toMatch(/no denominator remaining/);
      expect(
        checkMathAnswer(productSlip?.answer ?? "", product.answer, product.acceptableAnswers),
      ).toBe(true);
      expect(
        checkMathAnswer(
          productSlip?.answer ?? "",
          product.answer,
          product.acceptableAnswers,
          product.formatConstraint,
        ),
      ).toBe(false);
      expectCleanMath(productSlip?.diagnosis ?? "");

      const square = generateProblem(nodeId, seed, 3, "rational-square-cancel");
      expect(square.patternId).toBe("rational-square-cancel");
      expect(square.formatConstraint).toBe("canceled-quotient");
      const q = Number(square.answer.replace(/^x \+ /, ""));
      const squareSlip = square.mistakePatterns?.find((item) => item.id === "rational-left-uncanceled");
      expect(squareSlip?.answer).toBe(`(x + ${q})^2/(x + ${q})`);
      expect(squareSlip?.diagnosis).toContain(`$x + ${q}$`);
      expect(squareSlip?.diagnosis).toMatch(/fraction bar/);
      expect(squareSlip?.diagnosis).toContain("denominator of $1$");
      expect(checkMathAnswer(squareSlip?.answer ?? "", square.answer, square.acceptableAnswers)).toBe(
        true,
      );
      expect(
        checkMathAnswer(
          squareSlip?.answer ?? "",
          square.answer,
          square.acceptableAnswers,
          square.formatConstraint,
        ),
      ).toBe(false);
      expectCleanMath(squareSlip?.diagnosis ?? "");
    }

    for (const level of [undefined, 2] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 48; seed += 1) {
        const problem =
          level === undefined
            ? generateProblem(nodeId, seed)
            : generateProblem(nodeId, seed, level);
        seen.add(problem.patternId ?? "");
        if (problem.patternId === "radical-simplify") {
          expect(problem.formatConstraint, `d${level ?? "omitted"} seed ${seed}`).toBe(
            "simplified-radical",
          );
          expect(describeExpectedFormat(problem)).toBe("Format: simplified radical");
        }
        if (problem.patternId === "rational-cancel" || problem.patternId === "rational-product") {
          expect(problem.formatConstraint).toBe("canceled-quotient");
          expect(problem.mistakePatterns?.some((item) => item.id === "rational-left-uncanceled")).toBe(
            true,
          );
        }
      }
      expect([...seen].sort()).toEqual(["radical-simplify", "rational-cancel", "rational-product"]);
    }
  });

  it("requires a simplified radical on radical-simplify only", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 11, level);
        const label = `${node.id} d${level ?? "omitted"}`;
        if (other.patternId === "radical-simplify") {
          expect(node.id, label).toBe("rational-radical-expressions");
          expect(other.formatConstraint, label).toBe("simplified-radical");
          continue;
        }
        expect(other.formatConstraint, label).not.toBe("simplified-radical");
      }
    }

    for (let seed = 1; seed <= 16; seed += 1) {
      const warm = generateProblem("rational-radical-expressions", seed, 1);
      expect(warm.formatConstraint, `warmup ${seed}`).toBe("evaluated-integer");
      const hard = generateProblem("rational-radical-expressions", seed, 3);
      expect(hard.formatConstraint, `mastery ${seed}`).toBe("canceled-quotient");
    }

    function unfinishedRadicals(k: number, n: number, inside: number): string[] {
      const attempts = [`√${inside}`, `sqrt(${inside})`, `\\sqrt{${inside}}`, `1√${inside}`];
      for (let coeff = 2; coeff < k; coeff += 1) {
        if (k % coeff !== 0) continue;
        const reduced = k / coeff;
        attempts.push(`${coeff}√${reduced * reduced * n}`);
      }
      return attempts;
    }

    for (const level of [2, undefined] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem = generateProblem(
          "rational-radical-expressions",
          seed,
          level,
          "radical-simplify",
        );
        const label = `radical-simplify d${level ?? "omitted"} seed ${seed}`;
        expect(problem.patternId, label).toBe("radical-simplify");
        expect(problem.formatConstraint, label).toBe("simplified-radical");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: simplified radical");
        expect(cue, label).not.toMatch(/\d/);
        const parsed = problem.answer.match(/^([2-6])√(2|3|5|6|7|10)$/);
        expect(parsed, `${label} ${problem.answer}`).toBeTruthy();
        const k = Number(parsed?.[1]);
        const n = Number(parsed?.[2]);
        const inside = k * k * n;
        expect(problem.prompt, label).toContain(`\\sqrt{${inside}}`);

        for (const accepted of [problem.answer, ...problem.acceptableAnswers]) {
          expect(
            checkMathAnswer(
              accepted,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }

        const unsimplified = problem.mistakePatterns?.find(
          (item) => item.id === "radical-left-unsimplified",
        );
        expect(unsimplified?.answer, label).toBe(`√${inside}`);
        expect(unsimplified?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(unsimplified?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(unsimplified?.diagnosis ?? "", label).toMatch(/inside the radical/);
        expectCleanMath(unsimplified?.diagnosis ?? "");

        const outside = problem.mistakePatterns?.find(
          (item) => item.id === "radical-left-square-outside",
        );
        expect(outside?.answer, label).toBe(`${k * k}√${n}`);
        expect(outside?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(outside?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(outside?.diagnosis ?? "");
        expect(diagnoseMistake(problem, outside?.answer ?? "")?.patternId, label).toBe(
          "radical-left-square-outside",
        );
        expect(
          checkMathAnswer(outside?.answer ?? "", problem.answer, problem.acceptableAnswers),
          label,
        ).toBe(false);

        for (const attempt of unfinishedRadicals(k, n, inside)) {
          expect(
            checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers),
            `${label} unconstrained ${attempt}`,
          ).toBe(true);
          expect(
            checkMathAnswer(
              attempt,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${label} constrained ${attempt}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, attempt)?.patternId, `${label} ${attempt}`).toBe(
            "radical-left-unsimplified",
          );
          const note = diagnoseMistake(problem, attempt)?.diagnosis ?? "";
          expect(note, label).not.toMatch(/\d/);
          expect(note, label).not.toContain(problem.answer);
        }

        const twin = generateFreshTwin(problem, 9000 + seed * 17 + (level ?? 0));
        expect(twin.patternId, label).toBe("radical-simplify");
        expect(twin.formatConstraint, label).toBe("simplified-radical");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an exact trig value on unit-circle sine and cosine only", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 13, level);
        const label = `${node.id} d${level ?? "omitted"}`;
        if (other.patternId === "unit-circle-sine" || other.patternId === "unit-circle-cosine") {
          expect(node.id, label).toBe("unit-circle-radians");
          expect(other.formatConstraint, label).toBe("exact-trig");
          continue;
        }
        expect(other.formatConstraint, label).not.toBe("exact-trig");
      }
    }

    for (let seed = 1; seed <= 12; seed += 1) {
      const warm = generateProblem("unit-circle-radians", seed, 1);
      expect(warm.patternId, `warmup ${seed}`).toBe("straight-angle-radians");
      expect(warm.formatConstraint, `warmup ${seed}`).toBe("exact-radian");
      const hard = generateProblem("unit-circle-radians", seed, 3);
      expect(hard.patternId, `mastery ${seed}`).toBe("obtuse-radians");
      expect(hard.formatConstraint, `mastery ${seed}`).toBe("exact-radian");
      const degrees = generateProblem("unit-circle-radians", seed, 2, "degrees-to-radians");
      expect(degrees.formatConstraint, `degrees ${seed}`).toBe("exact-radian");
    }

    const unfinished: Record<string, string> = {
      "0": "0.0",
      "1": "1.0",
      "-1": "-1.0",
      "1/2": "0.5",
      "-1/2": "-0.5",
      "sqrt(2)/2": "sqrt(8)/4",
      "sqrt(3)/2": "sqrt(12)/4",
    };

    for (const patternId of ["unit-circle-sine", "unit-circle-cosine"] as const) {
      for (const level of [2, undefined] as const) {
        for (let seed = 1; seed <= 16; seed += 1) {
          const problem = generateProblem("unit-circle-radians", seed, level, patternId);
          const label = `${patternId} d${level ?? "omitted"} seed ${seed}`;
          expect(problem.patternId, label).toBe(patternId);
          expect(problem.formatConstraint, label).toBe("exact-trig");
          const cue = describeExpectedFormat(problem);
          expect(cue, label).toBe("Format: exact value");
          expect(cue, label).not.toMatch(/\d/);
          expect(unfinished[problem.answer], `${label} ${problem.answer}`).toBeTruthy();

          for (const accepted of [problem.answer]) {
            expect(
              checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
              `${label} ${accepted}`,
            ).toBe(true);
            expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
          }

          const slip = problem.mistakePatterns?.find((item) => item.id === "trig-left-unsimplified");
          expect(slip?.answer, label).toBe(unfinished[problem.answer]);
          expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
          expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
          expect(slip?.diagnosis ?? "", label).toMatch(/simplest exact form/);
          expectCleanMath(slip?.diagnosis ?? "");
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "trig-left-unsimplified",
          );
          expect(
            checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers),
            `${label} unconstrained`,
          ).toBe(true);
          expect(
            checkMathAnswer(
              slip?.answer ?? "",
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${label} constrained`,
          ).toBe(false);

          const twin = generateFreshTwin(problem, 8000 + seed * 19 + (level ?? 0));
          expect(twin.patternId, label).toBe(patternId);
          expect(twin.formatConstraint, label).toBe("exact-trig");
          expect(twin.prompt, label).not.toBe(problem.prompt);
        }
      }
    }
  }, 20_000);

  it("requires an exact radian on degree-to-radian patterns only", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const radianPatterns = new Set(["straight-angle-radians", "degrees-to-radians", "obtuse-radians"]);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 17, level);
        const label = `${node.id} d${level ?? "omitted"}`;
        if (radianPatterns.has(other.patternId ?? "")) {
          expect(node.id, label).toBe("unit-circle-radians");
          expect(other.formatConstraint, label).toBe("exact-radian");
          continue;
        }
        expect(other.formatConstraint, label).not.toBe("exact-radian");
      }
    }

    function doubled(answer: string): string {
      const match = answer.match(/^(?:([1-9]\d*))?pi(?:\/([1-9]\d*))?$/);
      expect(match, answer).toBeTruthy();
      const coeff = match?.[1] ? Number(match[1]) : 1;
      const den = match?.[2] ? Number(match[2]) : 1;
      return `${coeff * 2}pi/${den * 2}`;
    }

    for (const patternId of ["straight-angle-radians", "degrees-to-radians", "obtuse-radians"] as const) {
      const level = patternId === "straight-angle-radians" ? 1 : patternId === "obtuse-radians" ? 3 : 2;
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("unit-circle-radians", seed, level, patternId);
        const label = `${patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(patternId);
        expect(problem.formatConstraint, label).toBe("exact-radian");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: exact radian");
        expect(cue, label).not.toMatch(/\d/);
        const unfinished = doubled(problem.answer);
        const slip = problem.mistakePatterns?.find((item) => item.id === "radians-left-unreduced");
        expect(slip?.answer, label).toBe(unfinished);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/lowest terms/);
        expectCleanMath(slip?.diagnosis ?? "");
        for (const other of problem.mistakePatterns ?? []) {
          expect(other.diagnosis, `${label} ${other.id}`).not.toContain(problem.answer);
          expect(other.diagnosis, `${label} ${other.id}`).not.toMatch(/\d/);
          expectCleanMath(other.diagnosis);
        }
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        expect(diagnoseMistake(problem, problem.answer), label).toBeNull();
        expect(diagnoseMistake(problem, unfinished)?.patternId, label).toBe("radians-left-unreduced");
        expect(checkMathAnswer(unfinished, problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(unfinished, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        const twin = generateFreshTwin(problem, 7000 + seed * 13 + level);
        expect(twin.patternId, label).toBe(patternId);
        expect(twin.formatConstraint, label).toBe("exact-radian");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }

    for (let seed = 1; seed <= 8; seed += 1) {
      const sine = generateProblem("unit-circle-radians", seed, 2, "unit-circle-sine");
      expect(sine.formatConstraint, `sine ${seed}`).toBe("exact-trig");
      expect(sine.formatConstraint, `sine ${seed}`).not.toBe("exact-radian");
    }
  }, 20_000);

  it("requires an evaluated exponent on integer-exponent patterns only", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const exponentPatterns = new Set(["product-of-powers", "exponent-laws", "power-of-a-power"]);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 19, level);
        const label = `${node.id} d${level ?? "omitted"}`;
        if (exponentPatterns.has(other.patternId ?? "")) {
          expect(node.id, label).toBe("integer-exponents");
          expect(other.formatConstraint, label).toBe("evaluated-exponent");
          continue;
        }
        expect(other.formatConstraint, label).not.toBe("evaluated-exponent");
      }
    }

    const specs = [
      { patternId: "product-of-powers", level: 1 as const },
      { patternId: "exponent-laws", level: 2 as const },
      { patternId: "power-of-a-power", level: 3 as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("integer-exponents", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-exponent");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated exponent");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "exponent-left-uncombined");
        expect(slip?.answer, label).toMatch(/\d+[+*]?\d+/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/still an expression/);
        expectCleanMath(slip?.diagnosis ?? "");
        for (const accepted of [problem.answer, `n = ${problem.answer}`, `x^${problem.answer}`]) {
          expect(
            checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "exponent-left-uncombined",
        );
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        const twin = generateFreshTwin(problem, 6000 + seed * 11 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-exponent");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an evaluated integer on exponentials, logarithms, order of operations, limits, exponents and roots, signed arithmetic, multi-digit arithmetic, percent basics, algebra expressions, derivative applications, factors and multiples, integers, ratios, proportions, linear equations, quadratics, and matrix operations", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const evaluatedIntegerNodes = new Set([
      "exponentials-logarithms",
      "order-of-ops",
      "limits-continuity",
      "exponents-roots",
      "signed-arithmetic",
      "multi-digit-ops",
      "place-value",
      "percent-basics",
      "algebra-expressions",
      "derivative-applications",
      "factors-multiples",
      "integers-negatives",
      "ratios-rates",
      "proportions",
      "one-step-equations",
      "two-step-equations",
      "multi-step-equations",
      "perimeter-area",
      "angles-triangles",
      "pythagorean-theorem",
      "parallel-transversals",
      "similar-triangles",
      "scientific-notation",
      "sequences-series",
      "quadratic-formula",
      "matrix-operations",
      "determinants-inverses",
      "domain-range-asymptotes",
      "product-quotient-rules",
      "implicit-logarithmic-diff",
      "lhopital-indeterminate-limits",
      "u-substitution-integrals",
      "related-rates-optimization",
    ]);
    const mixedIntegerNodes = new Set([
      "derivatives-power-chain",
      "definite-integrals",
      "circles",
      "surface-area-volume",
      "stats-probability",
      "right-triangle-trig",
      "distance-midpoint",
      "fraction-meaning",
      "word-problem-modeling",
      "slope-intercept",
      "linear-systems",
      "graphing-lines",
      "function-composition-inverses",
      "rational-radical-expressions",
      "vectors-polar-intro",
      "eigenvalues-transformations",
    ]);
    const mixedIntegerPatterns = new Set([
      "product-rule-point",
      "chain-rule-point",
      "power-rule-at-point",
      "definite-power",
      "definite-power-bounds",
      "ftc-both-bounds",
      "circle-diameter",
      "stats-mean-three",
      "stats-mean-four",
      "horizontal-distance",
      "coordinate-distance",
      "cube-volume",
      "prism-volume",
      "prism-surface-area",
      "prism-missing-height",
      "trig-cosine-side",
      "trig-thirty-sixty-hypotenuse",
      "equivalent-numerator",
      "rate-times-time",
      "constant-rate-scaling",
      "slope-unit-run",
      "slope-two-points",
      "system-given-y",
      "system-add",
      "graph-read-y",
      "inverse-evaluate",
      "radical-perfect-square",
      "vector-dot",
      "vector-length",
      "vector-sum-length",
      "scalar-eigenvalue",
      "triangular-eigenvalue",
      "eigenvalue-trace",
      "eigenvalue-product",
    ]);
    const nonIntegerMixedPatterns = new Set([
      "power-rule",
      "quotient-rule-point",
      "u-sub-linear",
      "difference-quotient",
      "circle-area",
      "circle-circumference",
      "circle-area-from-diameter",
      "cylinder-volume",
      "probability-simple",
      "probability-complement",
      "trig-sine-ratio",
      "trig-sin",
      "trig-cos",
      "trig-tan",
      "coordinate-midpoint",
      "endpoint-from-midpoint",
      "simplify-fraction-easy",
      "simplify-fraction",
      "linear-cost-model",
      "slope-intercept-negative",
      "system-elimination-pair",
      "graph-equation",
      "compose-shifts",
      "compose-linear",
      "compose-twice",
      "radical-simplify",
      "rational-cancel",
      "rational-product",
      "rational-square-cancel",
      "vector-scale",
      "vector-add",
      "diagonal-transform",
    ]);
    const levels = [1, 2, 3, undefined] as const;
    let otherNodes = 0;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 19, level);
        const label = `${node.id} d${level ?? "omitted"} ${other.patternId}`;
        if (evaluatedIntegerNodes.has(node.id)) {
          expect(other.formatConstraint, label).toBe("evaluated-integer");
          continue;
        }
        if (mixedIntegerNodes.has(node.id)) {
          if (mixedIntegerPatterns.has(other.patternId ?? "")) {
            expect(other.formatConstraint, label).toBe("evaluated-integer");
          } else {
            expect(nonIntegerMixedPatterns.has(other.patternId ?? ""), label).toBe(true);
            expect(other.formatConstraint, label).not.toBe("evaluated-integer");
          }
          continue;
        }
        expect(other.formatConstraint, label).not.toBe("evaluated-integer");
      }
      if (!evaluatedIntegerNodes.has(node.id) && !mixedIntegerNodes.has(node.id)) otherNodes += 1;
    }
    expect(otherNodes).toBe(14);

    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("exponentials-logarithms", seed, level);
        const label = `d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip?.answer, label).toMatch(/^(?:\d+\*2\^\d+|\d+-1|ln\(\d+\)\/ln\(2\))$/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
      }
    }

    const specs = [
      { patternId: "exp-evaluate", level: 1 as const },
      { patternId: "exp-evaluate", level: 2 as const },
      { patternId: "log-base-2", level: 2 as const },
      { patternId: "exp-solve", level: 2 as const },
      { patternId: "exp-solve-shift", level: 3 as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("exponentials-logarithms", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        for (const accepted of [problem.answer, ...problem.acceptableAnswers]) {
          expect(
            checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        const twin = generateFreshTwin(problem, 6000 + seed * 11 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }

    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("order-of-ops", seed, level);
        const label = `order-of-ops d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip?.answer, label).toMatch(
          /^(?:\d+\+\d+\*\d+|\(\d+\+\d+\)\*\d+-\d+|\(\d+\+\d+\)\^2-\d+)$/,
        );
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
      }
    }

    const orderSpecs = [
      { patternId: "order-ops-add-mul", level: 1 as const },
      { patternId: "order-ops-add-mul", level: 2 as const },
      { patternId: "order-ops-parens", level: 2 as const },
      { patternId: "order-ops-power-parens", level: 3 as const },
    ];
    for (const spec of orderSpecs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("order-of-ops", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        for (const accepted of [problem.answer, ...problem.acceptableAnswers, `(${problem.answer})`]) {
          expect(
            checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        const twin = generateFreshTwin(problem, 7000 + seed * 11 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }

    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("limits-continuity", seed, level);
        const label = `limits-continuity d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        expect(problem.patternId, label).not.toBe("canceled-limit");
        if (level === 1) expect(problem.patternId, label).toBe("limit-polynomial");
        if (level === 3) expect(problem.patternId, label).toBe("limit-difference-of-cubes");
        if (level === 2 || level === undefined) {
          expect(["limit-removable", "limit-polynomial"], label).toContain(problem.patternId);
        }
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip?.answer, label).toMatch(
          /^(?:\d+\*\d+\+\d+|\d+\+\d+|\d+\*\d+\^2\+\d+\*\d+|3\*\d+\^2)$/,
        );
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
      }
    }

    const limitSpecs = [
      { patternId: "limit-polynomial", level: 1 as const },
      { patternId: "limit-removable", level: 2 as const },
      { patternId: "limit-polynomial", level: 2 as const },
      { patternId: "limit-difference-of-cubes", level: 3 as const },
    ];
    for (const spec of limitSpecs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("limits-continuity", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        for (const accepted of [problem.answer, `(${problem.answer})`, `x = ${problem.answer}`]) {
          expect(
            checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        const twin = generateFreshTwin(problem, 8000 + seed * 11 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an evaluated integer on scientific notation and sequences", () => {
    function leadingZero(ans: string): string {
      return `0${ans}`;
    }

    function scientificParts(prompt: string): { slip: string; expanded: string } {
      const braced = prompt.match(/\$(\d+(?:\.\d+)?) \\times 10\^\{(\d+)\}/);
      const plain = prompt.match(/\$(\d+(?:\.\d+)?) \\times 10\^(\d+)/);
      const match = braced ?? plain;
      expect(match, prompt).toBeTruthy();
      const coeff = match?.[1] ?? "";
      const exp = Number(match?.[2]);
      return { slip: `${coeff}*10^${exp}`, expanded: `${coeff}*${10 ** exp}` };
    }

    function sequenceSlip(problem: GeneratedProblem): string {
      if (problem.patternId === "arithmetic-next") {
        const match = problem.prompt.match(/starts at \$(\d+)\$ and adds \$(\d+)\$/);
        expect(match, problem.prompt).toBeTruthy();
        return `${match?.[1]}+${match?.[2]}`;
      }
      if (problem.patternId === "geometric-sum") {
        const match = problem.prompt.match(
          /starts at \$(\d+)\$ and multiplies by \$2\$ each step\. What is the sum of the first \$(\d+)\$ terms\?/,
        );
        expect(match, problem.prompt).toBeTruthy();
        return `${match?.[1]}*(2^${match?.[2]}-1)`;
      }
      if (problem.patternId === "arithmetic-term") {
        const match = problem.prompt.match(
          /starts at \$(\d+)\$ and adds \$(\d+)\$ each step\. What is the \$(\d+)\$th term\?/,
        );
        expect(match, problem.prompt).toBeTruthy();
        return `${match?.[1]}+(${match?.[3]}-1)*${match?.[2]}`;
      }
      if (problem.patternId === "geometric-term") {
        const match = problem.prompt.match(
          /starts at \$(\d+)\$ and multiplies by \$(\d+)\$ each step\. What is the \$(\d+)\$th term\?/,
        );
        expect(match, problem.prompt).toBeTruthy();
        return `${match?.[1]}*${match?.[2]}^(${match?.[3]}-1)`;
      }
      const match = problem.prompt.match(
        /starts at \$(\d+)\$ with difference \$(\d+)\$\. What is the sum of the first \$(\d+)\$ terms\?/,
      );
      expect(problem.patternId, problem.prompt).toBe("arithmetic-sum");
      expect(match, problem.prompt).toBeTruthy();
      return `${match?.[3]}*(2*${match?.[1]}+(${match?.[3]}-1)*${match?.[2]})/2`;
    }

    const levels = [1, 2, 3, undefined] as const;
    const specs = [
      { nodeId: "scientific-notation", patternId: "sci-notation-whole-power", level: 1 as const },
      { nodeId: "scientific-notation", patternId: "sci-notation-expand", level: 2 as const },
      { nodeId: "scientific-notation", patternId: "sci-notation-expand", level: undefined },
      { nodeId: "scientific-notation", patternId: "sci-notation-decimal-power", level: 3 as const },
      { nodeId: "sequences-series", patternId: "arithmetic-next", level: 1 as const },
      { nodeId: "sequences-series", patternId: "arithmetic-term", level: 2 as const },
      { nodeId: "sequences-series", patternId: "arithmetic-term", level: undefined },
      { nodeId: "sequences-series", patternId: "geometric-term", level: 2 as const },
      { nodeId: "sequences-series", patternId: "geometric-term", level: undefined },
      { nodeId: "sequences-series", patternId: "arithmetic-sum", level: 2 as const },
      { nodeId: "sequences-series", patternId: "arithmetic-sum", level: undefined },
      { nodeId: "sequences-series", patternId: "geometric-sum", level: 3 as const },
    ];

    for (const nodeId of ["scientific-notation", "sequences-series"] as const) {
      for (const level of levels) {
        for (let seed = 1; seed <= 8; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          expect(problem.formatConstraint, label).toBe("evaluated-integer");
          expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
          expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
          expect(describeExpectedFormat(problem), label).not.toMatch(/\d/);
        }
      }
    }

    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        seen.add(spec.patternId);
        expect(problem.patternId, label).toBe(spec.patternId);
        if (spec.level === undefined) expect(problem, label).not.toHaveProperty("difficulty");
        else expect(problem.difficulty, label).toBe(spec.level);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const ans = problem.answer;
        const accepted = [ans, `(${ans})`, `x = ${ans}`, ...problem.acceptableAnswers];
        const comma = Number(ans).toLocaleString("en-US");
        if (comma !== ans) accepted.push(comma);
        for (const attempt of accepted) {
          expect(
            checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${attempt}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, attempt), `${label} ${attempt}`).toBeNull();
        }
        const slip = problem.mistakePatterns?.[0];
        expect(slip?.id, label).toBe("expression-left-unevaluated");
        const expected =
          spec.nodeId === "scientific-notation"
            ? scientificParts(problem.prompt).slip
            : sequenceSlip(problem);
        expect(slip?.answer, label).toBe(expected);
        expect(checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        if (spec.nodeId === "scientific-notation") {
          const expanded = scientificParts(problem.prompt).expanded;
          for (const unfinished of [expanded, `${ans}.0`, leadingZero(ans)]) {
            expect(
              checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
              `${label} constrained ${unfinished}`,
            ).toBe(false);
            expect(
              checkMathAnswer(unfinished, ans, problem.acceptableAnswers),
              `${label} unconstrained ${unfinished}`,
            ).toBe(true);
          }
        }
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(
            checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          if (spec.nodeId === "scientific-notation") {
            expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
            expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
            expectCleanMath(mistake.diagnosis);
          }
        }
        const twin = generateFreshTwin(problem, 47000 + seed * 17 + (spec.level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(spec.patternId);
      }
    }

    const legacy = generateProblem("scientific-notation", 3);
    expect(legacy).not.toHaveProperty("difficulty");
    expect(legacy.prompt).toContain("6.8 \\times 10^2");
    expect(legacy.answer).toBe("680");
    expect(legacy.patternId).toBe("sci-notation-expand");

    const seven = generateProblem("scientific-notation", 1, 1, "sci-notation-whole-power");
    expect(scientificParts(seven.prompt).expanded).toBe("7*10");
    const ninety = generateProblem("scientific-notation", 4, 3, "sci-notation-decimal-power");
    expect(scientificParts(ninety.prompt).expanded).toBe("9.3*10000");
    expect(Number(ninety.answer).toLocaleString("en-US")).toBe("93,000");

    expect([...seen].sort()).toEqual([
      "arithmetic-next",
      "arithmetic-sum",
      "arithmetic-term",
      "geometric-sum",
      "geometric-term",
      "sci-notation-decimal-power",
      "sci-notation-expand",
      "sci-notation-whole-power",
    ]);
  }, 20_000);

  it("requires an evaluated integer on quadratic formula and matrix operations", () => {
    function parseQuadratic(prompt: string): { a: number; b: number; c: number } {
      const wrapped = prompt.match(/\$([^$]*x\^2[^$]*)\$/);
      if (!wrapped?.[1]) throw new Error(`Unparsed quadratic: ${prompt}`);
      const body = wrapped[1].replace(/\s*=\s*0\s*$/, "").trim();
      const lead = body.match(/^(-?)(\d*)x\^2(.*)$/);
      if (!lead) throw new Error(`Unparsed quadratic: ${prompt}`);
      const aMag = lead[2] ? Number(lead[2]) : 1;
      const a = lead[1] === "-" ? -aMag : aMag;
      let rest = lead[3] ?? "";
      let b = 0;
      const linear = rest.match(/^\s*([+-])\s*(\d*)x(.*)$/);
      if (linear) {
        const mag = linear[2] ? Number(linear[2]) : 1;
        b = linear[1] === "-" ? -mag : mag;
        rest = linear[3] ?? "";
      }
      let c = 0;
      if (rest.trim()) {
        const constant = rest.match(/^\s*([+-])\s*(\d+)\s*$/);
        if (!constant) throw new Error(`Unparsed quadratic tail: ${prompt}`);
        c = constant[1] === "-" ? -Number(constant[2]) : Number(constant[2]);
      }
      return { a, b, c };
    }

    function parseMatrices(prompt: string): Array<[number, number, number, number]> {
      const matches = [
        ...prompt.matchAll(
          /\\begin\{pmatrix\} (-?\d+) & (-?\d+) \\\\ (-?\d+) & (-?\d+) \\end\{pmatrix\}/g,
        ),
      ];
      if (matches.length < 2) throw new Error(`Unparsed matrices: ${prompt}`);
      return matches.slice(0, 2).map((match) => [
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4]),
      ]);
    }

    function expectedSlip(problem: GeneratedProblem): string {
      if (problem.patternId === "quadratic-discriminant" || problem.patternId === "quadratic-larger-root") {
        const { a, b, c } = parseQuadratic(problem.prompt);
        if (problem.patternId === "quadratic-discriminant") return `(${b})^2-4*(${c})`;
        if (a === 2) return `(-(${b})+sqrt(${b * b - 8 * c}))/4`;
        return `(-(${b})+sqrt(${b * b - 4 * c}))/2`;
      }
      const [left, right] = parseMatrices(problem.prompt);
      const [a, b, c, d] = left;
      const [e, f, g, h] = right;
      if (problem.patternId === "matrix-add-11") return `${a}+${e}`;
      if (problem.patternId === "matrix-add-entry") return `${b}+${f}`;
      if (problem.patternId === "matrix-product-trace") {
        return `(${a}*${e}+${b}*${g})+(${c}*${f}+${d}*${h})`;
      }
      const label = problem.prompt.match(/\$\((\d),(\d)\)\$/);
      const key = `${label?.[1] ?? ""}${label?.[2] ?? ""}`;
      if (key === "11") return `${a}*${e}+${b}*${g}`;
      if (key === "12") return `${a}*${f}+${b}*${h}`;
      if (key === "21") return `${c}*${e}+${d}*${g}`;
      return `${c}*${f}+${d}*${h}`;
    }

    function assertEvaluatedInteger(problem: GeneratedProblem, label: string, twinSeed: number) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      const cue = describeExpectedFormat(problem);
      expect(cue, label).toBe("Format: evaluated number");
      expect(cue, label).not.toMatch(/\d/);
      const ans = problem.answer;
      const accepted = [ans, `(${ans})`, `x = ${ans}`, ...problem.acceptableAnswers];
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${attempt}`,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), `${label} ${attempt}`).toBeNull();
      }
      const slips = problem.mistakePatterns ?? [];
      expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
      const unfinished = slips[0]!;
      if (problem.patternId === "quadratic-product") {
        const { b, c } = parseQuadratic(problem.prompt);
        const match = unfinished.answer.match(/^\((-?\d+)\)\*\((-?\d+)\)$/);
        expect(match, `${label} ${unfinished.answer}`).toBeTruthy();
        const p = Number(match?.[1]);
        const q = Number(match?.[2]);
        expect(p * q, label).toBe(c);
        expect(p + q + b, label).toBe(0);
        expect(String(c), label).toBe(ans);
      } else {
        expect(unfinished.answer, label).toBe(expectedSlip(problem));
      }
      expect(unfinished.diagnosis, label).toMatch(/unevaluated expression/);
      expect(unfinished.diagnosis, label).not.toMatch(/\d/);
      expect(unfinished.diagnosis.length, label).toBeGreaterThan(40);
      expectCleanMath(unfinished.diagnosis);
      expect(checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers), label).toBe(true);
      expect(
        checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
        label,
      ).toBe(false);
      expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
        "expression-left-unevaluated",
      );
      const siblings = slips.filter((item) => item.id !== "expression-left-unevaluated");
      for (const mistake of siblings) {
        expect(
          checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${mistake.id}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
      }
      const has = (id: string) => slips.some((item) => item.id === id);
      if (problem.patternId === "quadratic-discriminant") {
        expect(has("discriminant-sign"), label).toBe(parseQuadratic(problem.prompt).c !== 0);
      } else if (problem.patternId === "quadratic-larger-root") {
        expect(has("quadratic-smaller-root"), label).toBe(!unfinished.answer.includes("sqrt(0)"));
      } else if (problem.patternId === "quadratic-product") {
        const match = unfinished.answer.match(/^\((-?\d+)\)\*\((-?\d+)\)$/);
        const p = Number(match?.[1]);
        const q = Number(match?.[2]);
        expect(has("quadratic-sum-for-product"), label).toBe(p + q !== p * q);
      } else if (problem.patternId === "matrix-product-entry") {
        const parts = unfinished.answer.match(/^(-?\d+)\*(-?\d+)\+(-?\d+)\*(-?\d+)$/);
        expect(parts, label).toBeTruthy();
        const second = Number(parts?.[3]) * Number(parts?.[4]);
        expect(has("matrix-single-product"), label).toBe(second !== 0);
        expect(has("matrix-entry-off-by-one"), label).toBe(true);
      } else if (problem.patternId === "matrix-add-entry") {
        const parts = unfinished.answer.match(/^(-?\d+)\+(-?\d+)$/);
        expect(parts, label).toBeTruthy();
        const left = Number(parts?.[1]);
        const right = Number(parts?.[2]);
        expect(has("matrix-multiplied-instead"), label).toBe(left * right !== left + right);
        expect(has("matrix-added-an-extra-one"), label).toBe(left * right !== left + right + 1);
      } else if (problem.patternId === "matrix-add-11") {
        expect(has("matrix-multiplied-instead"), label).toBe(true);
      } else {
        expect(problem.patternId, label).toBe("matrix-product-trace");
        expect(has("matrix-trace-one-diagonal"), label).toBe(true);
        expect(has("matrix-trace-off-by-one"), label).toBe(true);
      }
      const twin = generateFreshTwin(problem, twinSeed);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
      expect(twin.patternId, label).toBe(problem.patternId);
      expect(twin.prompt, label).not.toBe(problem.prompt);
    }

    function hunt(
      nodeId: "quadratic-formula" | "matrix-operations",
      level: 1 | 2 | 3 | undefined,
      patternId: string,
      pred: (problem: GeneratedProblem) => boolean,
    ): GeneratedProblem {
      for (let seed = 1; seed <= 400; seed += 1) {
        const problem = generateProblem(nodeId, seed, level, patternId);
        if (pred(problem)) return problem;
      }
      throw new Error(`No ${patternId} edge within 400 seeds`);
    }

    const levels = [1, 2, 3, undefined] as const;
    for (const nodeId of ["quadratic-formula", "matrix-operations"] as const) {
      for (const level of levels) {
        for (let seed = 1; seed <= 8; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          expect(problem.formatConstraint, label).toBe("evaluated-integer");
          expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
          expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
          expect(describeExpectedFormat(problem), label).not.toMatch(/\d/);
        }
      }
    }

    const specs = [
      { nodeId: "quadratic-formula", patternId: "quadratic-discriminant", level: 1 },
      { nodeId: "quadratic-formula", patternId: "quadratic-discriminant", level: 2 },
      { nodeId: "quadratic-formula", patternId: "quadratic-discriminant", level: undefined },
      { nodeId: "quadratic-formula", patternId: "quadratic-larger-root", level: 2 },
      { nodeId: "quadratic-formula", patternId: "quadratic-larger-root", level: undefined },
      { nodeId: "quadratic-formula", patternId: "quadratic-larger-root", level: 3 },
      { nodeId: "quadratic-formula", patternId: "quadratic-product", level: 2 },
      { nodeId: "quadratic-formula", patternId: "quadratic-product", level: undefined },
      { nodeId: "matrix-operations", patternId: "matrix-add-11", level: 1 },
      { nodeId: "matrix-operations", patternId: "matrix-product-entry", level: 2 },
      { nodeId: "matrix-operations", patternId: "matrix-product-entry", level: undefined },
      { nodeId: "matrix-operations", patternId: "matrix-add-entry", level: 2 },
      { nodeId: "matrix-operations", patternId: "matrix-add-entry", level: undefined },
      { nodeId: "matrix-operations", patternId: "matrix-product-trace", level: 3 },
    ] as const;
    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        seen.add(spec.patternId);
        expect(problem.patternId, label).toBe(spec.patternId);
        if (spec.level === undefined) expect(problem, label).not.toHaveProperty("difficulty");
        else expect(problem.difficulty, label).toBe(spec.level);
        assertEvaluatedInteger(problem, label, 53000 + seed * 19 + (spec.level ?? 4));
      }
    }

    const zeroConstant = hunt("quadratic-formula", 2, "quadratic-discriminant", (problem) =>
      (problem.mistakePatterns?.[0]?.answer ?? "").includes("-4*(0)"),
    );
    assertEvaluatedInteger(zeroConstant, "quadratic c = 0", 54001);
    expect(zeroConstant.mistakePatterns?.some((item) => item.id === "discriminant-sign")).toBe(false);

    const equalRoots = hunt("quadratic-formula", 2, "quadratic-larger-root", (problem) =>
      (problem.mistakePatterns?.[0]?.answer ?? "").includes("sqrt(0)"),
    );
    assertEvaluatedInteger(equalRoots, "quadratic p = q", 54002);
    expect(equalRoots.mistakePatterns?.some((item) => item.id === "quadratic-smaller-root")).toBe(false);

    const zeroSecond = hunt("matrix-operations", 2, "matrix-product-entry", (problem) => {
      if (!problem.prompt.includes("(1,1)")) return false;
      return /\+0\*\d+$|\+\d+\*0$/.test(problem.mistakePatterns?.[0]?.answer ?? "");
    });
    assertEvaluatedInteger(zeroSecond, "matrix b * g = 0", 54003);
    expect(zeroSecond.mistakePatterns?.some((item) => item.id === "matrix-single-product")).toBe(false);

    const sameProduct = hunt("matrix-operations", 2, "matrix-add-entry", (problem) => {
      const match = problem.mistakePatterns?.[0]?.answer.match(/^(-?\d+)\+(-?\d+)$/);
      if (!match) return false;
      const left = Number(match[1]);
      const right = Number(match[2]);
      return left * right === left + right;
    });
    assertEvaluatedInteger(sameProduct, "matrix b * f = b + f", 54004);
    expect(sameProduct.mistakePatterns?.some((item) => item.id === "matrix-multiplied-instead")).toBe(
      false,
    );

    const zeroAnswer = hunt(
      "quadratic-formula",
      2,
      "quadratic-product",
      (problem) => problem.answer === "0",
    );
    assertEvaluatedInteger(zeroAnswer, "quadratic answer 0", 54005);

    const negativeAnswer = hunt("quadratic-formula", 2, "quadratic-larger-root", (problem) =>
      problem.answer.startsWith("-"),
    );
    assertEvaluatedInteger(negativeAnswer, "quadratic negative answer", 54006);

    expect([...seen].sort()).toEqual([
      "matrix-add-11",
      "matrix-add-entry",
      "matrix-product-entry",
      "matrix-product-trace",
      "quadratic-discriminant",
      "quadratic-larger-root",
      "quadratic-product",
    ]);
  }, 20_000);

  it("requires an evaluated integer on perimeter, angles, the Pythagorean theorem, transversals, and similar triangles", () => {
    const specs = [
      { nodeId: "perimeter-area", level: 1 as const, patternId: "square-perimeter" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "rectangle-area" },
      { nodeId: "perimeter-area", level: undefined, patternId: "rectangle-area" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "triangle-area" },
      { nodeId: "perimeter-area", level: undefined, patternId: "triangle-area" },
      { nodeId: "perimeter-area", level: 3 as const, patternId: "rectangle-missing-width" },
      { nodeId: "angles-triangles", level: 1 as const, patternId: "angle-complement" },
      { nodeId: "angles-triangles", level: 2 as const, patternId: "triangle-third-angle" },
      { nodeId: "angles-triangles", level: undefined, patternId: "triangle-third-angle" },
      { nodeId: "angles-triangles", level: 3 as const, patternId: "triangle-exterior-angle" },
      { nodeId: "pythagorean-theorem", level: 1 as const, patternId: "pythagorean-hypotenuse-friendly" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-hypotenuse" },
      { nodeId: "pythagorean-theorem", level: undefined, patternId: "pythagorean-hypotenuse" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-leg" },
      { nodeId: "pythagorean-theorem", level: undefined, patternId: "pythagorean-leg" },
      { nodeId: "pythagorean-theorem", level: 3 as const, patternId: "pythagorean-missing-leg" },
      { nodeId: "parallel-transversals", level: 1 as const, patternId: "transversal-corresponding-easy" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-corresponding" },
      { nodeId: "parallel-transversals", level: undefined, patternId: "transversal-corresponding" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-alternate" },
      { nodeId: "parallel-transversals", level: undefined, patternId: "transversal-alternate" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-consecutive" },
      { nodeId: "parallel-transversals", level: undefined, patternId: "transversal-consecutive" },
      { nodeId: "parallel-transversals", level: 3 as const, patternId: "transversal-consecutive-interior" },
      { nodeId: "similar-triangles", level: 1 as const, patternId: "similar-double-height" },
      { nodeId: "similar-triangles", level: 2 as const, patternId: "similar-missing-side" },
      { nodeId: "similar-triangles", level: undefined, patternId: "similar-missing-side" },
      { nodeId: "similar-triangles", level: 3 as const, patternId: "similar-smaller-height" },
    ];
    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        seen.add(problem.patternId ?? "");
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const ans = problem.answer;
        const accepted = [
          ans,
          `${ans}°`,
          `(${ans}°)`,
          `(${ans})°`,
          `${ans} degrees`,
          `(${ans} degrees)`,
          `${ans} cm^2`,
          `(${ans} cm^2)`,
          `c = ${ans}`,
          `b = ${ans}`,
          ...problem.acceptableAnswers,
        ];
        for (const attempt of accepted) {
          expect(
            checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${attempt}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, attempt), `${label} ${attempt}`).toBeNull();
        }
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
        expect(slip?.answer, label).toMatch(/[+\-*/]|sqrt\(/);
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(
            checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 31000 + seed * 17 + (spec.level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
    expect([...seen].sort()).toEqual([
      "angle-complement",
      "pythagorean-hypotenuse",
      "pythagorean-hypotenuse-friendly",
      "pythagorean-leg",
      "pythagorean-missing-leg",
      "rectangle-area",
      "rectangle-missing-width",
      "similar-double-height",
      "similar-missing-side",
      "similar-smaller-height",
      "square-perimeter",
      "transversal-alternate",
      "transversal-consecutive",
      "transversal-consecutive-interior",
      "transversal-corresponding",
      "transversal-corresponding-easy",
      "triangle-area",
      "triangle-exterior-angle",
      "triangle-third-angle",
    ]);
  }, 20_000);

  it("requires an evaluated integer on every algebra-expressions builder", () => {
    const levels = [1, 2, 3, undefined] as const;
    const corePatterns = new Set<string>();
    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("algebra-expressions", seed, level);
        const label = `algebra-expressions d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("eval-sum");
        if (level === 3) expect(problem.patternId, label).toBe("eval-square-term");
        if (level === 2 || level === undefined) {
          expect(["eval-add", "eval-subtract"], label).toContain(problem.patternId);
          corePatterns.add(problem.patternId ?? "");
        }
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 17000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
    expect([...corePatterns].sort()).toEqual(["eval-add", "eval-subtract"]);
  }, 20_000);

  it("requires an evaluated integer on every exponents-roots builder", () => {
    const levels = [1, 2, 3, undefined] as const;
    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("exponents-roots", seed, level);
        const label = `exponents-roots d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("square-root-perfect");
        if (level === 3) expect(problem.patternId, label).toBe("cube-plus-square-root");
        if (level === 2 || level === undefined) expect(problem.patternId, label).toBe("power-plus-sqrt");
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 9000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an evaluated integer on every signed-arithmetic builder", () => {
    const levels = [1, 2, 3, undefined] as const;
    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("signed-arithmetic", seed, level);
        const label = `signed-arithmetic d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("add-a-negative");
        if (level === 3) expect(problem.patternId, label).toBe("negative-product-minus-negative");
        if (level === 2 || level === undefined) {
          expect(["subtract-negative", "negative-product-minus"], label).toContain(problem.patternId);
        }
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 11000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an evaluated integer on every multi-digit-ops builder", () => {
    const levels = [1, 2, 3, undefined] as const;
    for (const level of levels) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("multi-digit-ops", seed, level);
        const label = `multi-digit-ops d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) {
          expect(["multi-digit-multiply-small", "multi-digit-subtract-small"], label).toContain(
            problem.patternId,
          );
        }
        if (level === 3) {
          expect(["multi-digit-multiply-large", "multi-digit-subtract-regroup"], label).toContain(
            problem.patternId,
          );
        }
        if (level === 2 || level === undefined) {
          expect(["multi-digit-multiply", "multi-digit-subtract"], label).toContain(problem.patternId);
        }
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 13000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires an evaluated integer on factors, integers, ratios, and proportions", () => {
    const levels = [1, 2, 3, undefined] as const;
    const nodes = [
      "factors-multiples",
      "integers-negatives",
      "ratios-rates",
      "proportions",
    ] as const;
    const seen = new Set<string>();
    for (const nodeId of nodes) {
      for (const level of levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          seen.add(problem.patternId ?? "");
          if (nodeId === "factors-multiples") {
            if (level === 1) expect(problem.patternId, label).toBe("factors-gcf-easy");
            if (level === 3) expect(problem.patternId, label).toBe("factors-lcm-three");
            if (level === 2 || level === undefined) {
              expect(["factors-gcf", "factors-lcm"], label).toContain(problem.patternId);
            }
          }
          if (nodeId === "integers-negatives") {
            if (level === 1) expect(problem.patternId, label).toBe("number-line-move-right-small");
            if (level === 3) expect(problem.patternId, label).toBe("number-line-cross-zero-left");
            if (level === 2 || level === undefined) {
              expect(problem.patternId, label).toBe("number-line-move-right");
            }
          }
          if (nodeId === "ratios-rates") {
            if (level === 1) expect(problem.patternId, label).toBe("unit-rate-speed");
            if (level === 3) expect(problem.patternId, label).toBe("unit-rate-scale");
            if (level === 2 || level === undefined) {
              expect(problem.patternId, label).toBe("unit-rate-hourly");
            }
          }
          if (nodeId === "proportions") {
            if (level === 1) expect(problem.patternId, label).toBe("proportion-double");
            if (level === 3) expect(problem.patternId, label).toBe("proportion-unknown-denominator");
            if (level === 2 || level === undefined) {
              expect(problem.patternId, label).toBe("solve-proportion-scale");
            }
          }
          expect(problem.formatConstraint, label).toBe("evaluated-integer");
          const cue = describeExpectedFormat(problem);
          expect(cue, label).toBe("Format: evaluated number");
          expect(cue, label).not.toMatch(/\d/);
          const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
          expect(slip, label).toBeTruthy();
          expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
          expect(slip?.answer, label).toMatch(/[+\-*/]/);
          expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
          expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
          expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
          expectCleanMath(slip?.diagnosis ?? "");
          expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
            true,
          );
          expect(
            checkMathAnswer(
              slip?.answer ?? "",
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            label,
          ).toBe(false);
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "expression-left-unevaluated",
          );
          const siblings = (problem.mistakePatterns ?? []).filter(
            (item) => item.id !== "expression-left-unevaluated",
          );
          expect(siblings.length, label).toBeGreaterThan(0);
          for (const mistake of siblings) {
            expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
          }
          const twin = generateFreshTwin(problem, 21000 + seed * 11 + (level ?? 0));
          expect(twin.formatConstraint, label).toBe("evaluated-integer");
          expect(twin.patternId, label).toBe(problem.patternId);
          expect(twin.prompt, label).not.toBe(problem.prompt);
        }
      }
    }
    expect([...seen].sort()).toEqual([
      "factors-gcf",
      "factors-gcf-easy",
      "factors-lcm",
      "factors-lcm-three",
      "number-line-cross-zero-left",
      "number-line-move-right",
      "number-line-move-right-small",
      "proportion-double",
      "proportion-unknown-denominator",
      "solve-proportion-scale",
      "unit-rate-hourly",
      "unit-rate-scale",
      "unit-rate-speed",
    ]);
  }, 20_000);

  it("requires an evaluated integer on place-value digit values and integer word-problem rates", () => {
    function expectDigitValue(problem: GeneratedProblem, label: string) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      const cue = describeExpectedFormat(problem);
      expect(cue, label).toBe("Format: evaluated number");
      expect(cue, label).not.toMatch(/\d/);
      const parsed = readPlacePrompt(problem.prompt);
      const place = 10 ** parsed.place;
      const ans = problem.answer;
      expect(ans, label).toBe(String(Number(parsed.digit) * place));
      const expression = `${parsed.digit}*${place}`;
      expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
      expect(problem.mistakePatterns?.[0]?.answer, label).toBe(expression);
      const comma = Number(ans).toLocaleString("en-US");
      const accepted = [ans, `x = ${ans}`, ...problem.acceptableAnswers];
      if (comma !== ans) {
        expect(comma, label).toMatch(/,/);
        accepted.push(comma);
      }
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${attempt}`,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), `${label} ${attempt}`).toBeNull();
      }
      for (const unfinished of [expression, `${ans}+0`, `${ans}/1`]) {
        expect(checkMathAnswer(unfinished, ans, problem.acceptableAnswers), `${label} ${unfinished}`).toBe(
          true,
        );
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${unfinished}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, unfinished)?.patternId, `${label} ${unfinished}`).toBe(
          "expression-left-unevaluated",
        );
        expect(diagnoseMistake(problem, unfinished)?.diagnosis ?? "", `${label} ${unfinished}`).not.toMatch(
          /\d/,
        );
      }
      const slips = problem.mistakePatterns ?? [];
      expect(slips.length, label).toBeGreaterThan(1);
      for (const mistake of slips) {
        expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
        expectCleanMath(mistake.diagnosis);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toContain(ans);
        if (comma !== ans) expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toContain(comma);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
      }
      const twin = generateFreshTwin(problem, 91000 + ans.length * 17 + place);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
      expect(twin.patternId, label).toBe(problem.patternId);
      expect(twin.prompt, label).not.toBe(problem.prompt);
    }

    const levels = [1, 2, 3, undefined] as const;
    for (const level of levels) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("place-value", seed, level);
        const label = `place-value d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) {
          expect(["place-value-hundreds", "place-value-tens"], label).toContain(problem.patternId);
        }
        if (level === 3) {
          expect(
            ["place-value-ten-thousands", "place-value-hundred-thousands"],
            label,
          ).toContain(problem.patternId);
        }
        if (level === 2 || level === undefined) {
          expect(["place-value-hundreds", "place-value-thousands"], label).toContain(problem.patternId);
        }
        expectDigitValue(problem, label);
      }
    }

    const placeSpecs = [
      { patternId: "place-value-hundreds", level: 1 as const },
      { patternId: "place-value-tens", level: 1 as const },
      { patternId: "place-value-hundreds", level: 2 as const },
      { patternId: "place-value-thousands", level: 2 as const },
      { patternId: "place-value-hundreds", level: undefined },
      { patternId: "place-value-thousands", level: undefined },
      { patternId: "place-value-ten-thousands", level: 3 as const },
      { patternId: "place-value-hundred-thousands", level: 3 as const },
    ];
    const seenPlaces = new Set<string>();
    for (const spec of placeSpecs) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const problem = generateProblem("place-value", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        seenPlaces.add(spec.patternId);
        expectDigitValue(problem, label);
      }
    }
    expect([...seenPlaces].sort()).toEqual([
      "place-value-hundred-thousands",
      "place-value-hundreds",
      "place-value-ten-thousands",
      "place-value-tens",
      "place-value-thousands",
    ]);

    for (let seed = 1; seed <= 8; seed += 1) {
      const expanded = generateProblem("place-value", seed, 2, "place-value-expanded");
      const label = `place-value-expanded seed ${seed}`;
      expect(expanded.patternId, label).toBe("place-value-expanded");
      expect(expanded.formatConstraint, label).toBe("place-sum");
      expect(describeExpectedFormat(expanded), label).toBe("Format: expanded sum");
      expect(expanded.mistakePatterns?.map((item) => item.id), label).toEqual([
        "collapsed-expanded-form",
      ]);
      const collapsed = expanded.mistakePatterns?.[0];
      expect(collapsed?.answer, label).toMatch(/^\d+$/);
      expect(collapsed?.diagnosis.length ?? 0, label).toBeGreaterThan(40);
      expect(collapsed?.diagnosis ?? "", label).not.toMatch(/\d/);
      expectCleanMath(collapsed?.diagnosis ?? "");
      expect(collapsed?.diagnosis ?? "", label).not.toContain(expanded.answer);
      expect(collapsed?.diagnosis ?? "", label).not.toContain(collapsed?.answer ?? "");
      expect(diagnoseMistake(expanded, collapsed?.answer ?? "")?.patternId, label).toBe(
        "collapsed-expanded-form",
      );
      const twin = generateFreshTwin(expanded, 92000 + seed);
      expect(twin.patternId, label).toBe("place-value-expanded");
      expect(twin.formatConstraint, label).toBe("place-sum");
      expect(twin.mistakePatterns?.map((item) => item.id), label).toEqual(["collapsed-expanded-form"]);
      expect(twin.prompt, label).not.toBe(expanded.prompt);
    }

    function expectIntegerRate(problem: GeneratedProblem, expression: string, label: string) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
      expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
      expect(problem.mistakePatterns?.[0]?.answer, label).toBe(expression);
      const ans = problem.answer;
      for (const attempt of [ans, `x = ${ans}`]) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${attempt}`,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), `${label} ${attempt}`).toBeNull();
      }
      for (const unfinished of [expression, `${ans}+0`, `${ans}/1`]) {
        expect(checkMathAnswer(unfinished, ans, problem.acceptableAnswers), `${label} ${unfinished}`).toBe(
          true,
        );
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${unfinished}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, unfinished)?.patternId, `${label} ${unfinished}`).toBe(
          "expression-left-unevaluated",
        );
      }
      for (const mistake of problem.mistakePatterns ?? []) {
        expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
        expectCleanMath(mistake.diagnosis);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toContain(ans);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
      }
      const twin = generateFreshTwin(problem, 93000 + expression.length * 19);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
      expect(twin.patternId, label).toBe(problem.patternId);
      expect(twin.prompt, label).not.toBe(problem.prompt);
    }

    for (const level of levels) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("word-problem-modeling", seed, level);
        const label = `word-problem-modeling d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        if (level === 1) {
          expect(problem.patternId, label).toBe("rate-times-time");
          const drive = problem.prompt.match(/\$(\d+)\$ miles per hour[\s\S]*\$(\d+)\$ hours/);
          expect(drive, problem.prompt).toBeTruthy();
          expectIntegerRate(problem, `${drive?.[1]}*${drive?.[2]}`, label);
        } else if (level === 3) {
          expect(problem.patternId, label).toBe("linear-cost-model");
          expect(problem.formatConstraint, label).toBeUndefined();
        } else {
          expect(problem.patternId, label).toBe("constant-rate-scaling");
          const scale = problem.prompt.match(
            /\$(\d+)\$ miles in \$(\d+)\$ hours[\s\S]*\$(\d+)\$ hours/,
          );
          expect(scale, problem.prompt).toBeTruthy();
          expectIntegerRate(problem, `${scale?.[1]}/${scale?.[2]}*${scale?.[3]}`, label);
        }
      }
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const cost = generateProblem("word-problem-modeling", seed, 3, "linear-cost-model");
      const label = `linear-cost-model seed ${seed}`;
      expect(cost.patternId, label).toBe("linear-cost-model");
      expect(cost.formatConstraint, label).toBeUndefined();
      const swapped = cost.mistakePatterns?.find((item) => item.id === "swapped-flat-and-rate");
      expect(swapped, label).toBeTruthy();
      expect(swapped?.diagnosis.length ?? 0, label).toBeGreaterThan(40);
      expect(swapped?.diagnosis ?? "", label).not.toMatch(/\d/);
      expect(swapped?.diagnosis ?? "", label).toContain("$x$");
      expectCleanMath(swapped?.diagnosis ?? "");
      expect(swapped?.diagnosis ?? "", label).not.toContain(cost.answer);
      for (const accepted of cost.acceptableAnswers) {
        expect(swapped?.diagnosis ?? "", `${label} ${accepted}`).not.toContain(accepted);
      }
      expect(diagnoseMistake(cost, swapped?.answer ?? "")?.patternId, label).toBe(
        "swapped-flat-and-rate",
      );
      const twin = generateFreshTwin(cost, 94000 + seed);
      expect(twin.patternId, label).toBe("linear-cost-model");
      expect(twin.formatConstraint, label).toBeUndefined();
      expect(twin.prompt, label).not.toBe(cost.prompt);
    }
  }, 20_000);

  it("requires an evaluated integer on one-step, two-step, and multi-step equations", () => {
    function expectedSlip(problem: GeneratedProblem): string {
      const prompt = problem.prompt;
      if (problem.patternId === "one-step-subtract") {
        const match = prompt.match(/\$x - (\d+) = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `${match?.[2]}+${match?.[1]}`;
      }
      if (problem.patternId === "one-step-add") {
        const match = prompt.match(/\$x \+ (\d+) = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `${match?.[2]}-${match?.[1]}`;
      }
      if (problem.patternId === "one-step-multiply") {
        const match = prompt.match(/\$(\d+)x = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `${match?.[2]}/${match?.[1]}`;
      }
      if (problem.patternId === "one-step-divide") {
        const match = prompt.match(/\\frac\{x\}\{(\d+)\} = (\d+)/);
        expect(match, prompt).toBeTruthy();
        return `${match?.[2]}*${match?.[1]}`;
      }
      if (problem.patternId === "two-step-negative-coeff") {
        const match = prompt.match(/\$-(\d+)x \+ (\d+) = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `(${match?.[3]}-${match?.[2]})/(-${match?.[1]})`;
      }
      if (problem.patternId === "two-step-add") {
        const match = prompt.match(/\$(\d+)x \+ (\d+) = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `(${match?.[3]}-${match?.[2]})/${match?.[1]}`;
      }
      if (problem.patternId === "two-step-subtract") {
        const match = prompt.match(/\$(\d+)x - (\d+) = (-?\d+)\$/);
        expect(match, prompt).toBeTruthy();
        return `(${match?.[3]}+${match?.[2]})/${match?.[1]}`;
      }
      if (problem.patternId === "multi-step-distribute") {
        const match = prompt.match(/\$(\d+)\(x \+ (\d+)\) = (\d+)x \+ (\d+)\$/);
        expect(match, prompt).toBeTruthy();
        const a = Number(match?.[1]);
        const b = Number(match?.[2]);
        const c = Number(match?.[3]);
        const d = Number(match?.[4]);
        return `(${d}-${a * b})/${a - c}`;
      }
      const warm = prompt.match(/\$(\d+)x \+ (\d+) = (\d+)x \+ (\d+)\$/);
      if (warm) {
        const a = Number(warm[1]);
        const b = Number(warm[2]);
        const c = Number(warm[3]);
        const d = Number(warm[4]);
        return `(${d}-${b})/${a - c}`;
      }
      const core = prompt.match(/\$(\d+)x - (\d+) = (.+)\$\./);
      expect(problem.patternId, prompt).toBe("multi-step-both-sides");
      expect(core, prompt).toBeTruthy();
      const a = Number(core?.[1]);
      const b = Number(core?.[2]);
      const rhs = core?.[3] ?? "";
      const withConst = rhs.match(/^(?:(\d+)x|x) ([+-]) (\d+)$/);
      const bare = rhs.match(/^(?:(\d+)x|x)$/);
      let c = 0;
      let d = 0;
      if (withConst) {
        c = withConst[1] ? Number(withConst[1]) : 1;
        d = Number(withConst[3]) * (withConst[2] === "-" ? -1 : 1);
      } else if (bare) {
        c = bare[1] ? Number(bare[1]) : 1;
      } else {
        throw new Error(`Unparsed multi-step right side: ${prompt}`);
      }
      return `(${d}+${b})/${a - c}`;
    }

    const levels = [1, 2, 3, undefined] as const;
    const nodes = ["one-step-equations", "two-step-equations", "multi-step-equations"] as const;
    const seen = new Set<string>();
    for (const nodeId of nodes) {
      for (const level of levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          seen.add(problem.patternId ?? "");
          if (nodeId === "one-step-equations") {
            if (level === 1) expect(problem.patternId, label).toBe("one-step-subtract");
            if (level === 3) expect(problem.patternId, label).toBe("one-step-divide");
            if (level === 2 || level === undefined) {
              expect(["one-step-add", "one-step-multiply"], label).toContain(problem.patternId);
            }
          }
          if (nodeId === "two-step-equations") {
            if (level === 1) expect(problem.patternId, label).toBe("two-step-add");
            if (level === 3) expect(problem.patternId, label).toBe("two-step-negative-coeff");
            if (level === 2 || level === undefined) {
              expect(["two-step-add", "two-step-subtract"], label).toContain(problem.patternId);
            }
          }
          if (nodeId === "multi-step-equations") {
            if (level === 1 || level === 2 || level === undefined) {
              expect(problem.patternId, label).toBe("multi-step-both-sides");
            }
            if (level === 3) expect(problem.patternId, label).toBe("multi-step-distribute");
          }
          expect(problem.formatConstraint, label).toBe("evaluated-integer");
          const ans = problem.answer;
          for (const accepted of [ans, `x = ${ans}`]) {
            expect(
              checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
              `${label} ${accepted}`,
            ).toBe(true);
            expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
          }
          const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
          expect(slip?.answer, label).toBe(expectedSlip(problem));
          expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
          expect(checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers), label).toBe(true);
          expect(
            checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers, problem.formatConstraint),
            label,
          ).toBe(false);
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "expression-left-unevaluated",
          );
          const siblings = (problem.mistakePatterns ?? []).filter(
            (item) => item.id !== "expression-left-unevaluated",
          );
          expect(siblings.length, label).toBeGreaterThan(0);
          for (const mistake of siblings) {
            expect(
              checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
              `${label} ${mistake.id}`,
            ).toBe(false);
            expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
          }
          const twin = generateFreshTwin(problem, 41000 + seed * 19 + nodeId.length + (level ?? 0));
          expect(twin.formatConstraint, label).toBe("evaluated-integer");
          expect(twin.patternId, label).toBe(problem.patternId);
          expect(twin.prompt, label).not.toBe(problem.prompt);
        }
      }
    }
    expect([...seen].sort()).toEqual([
      "multi-step-both-sides",
      "multi-step-distribute",
      "one-step-add",
      "one-step-divide",
      "one-step-multiply",
      "one-step-subtract",
      "two-step-add",
      "two-step-negative-coeff",
      "two-step-subtract",
    ]);
  }, 20_000);

  it("requires an evaluated integer on integer-valued calculus derivative and integral patterns", () => {
    function expectedSlip(problem: GeneratedProblem): string {
      if (problem.patternId === "product-rule-point") {
        const parsed = problem.prompt.match(
          /If \$f\(x\) = \(x\+(\d+)\)\(x\+(\d+)\)\$, what is \$f'\((\d+)\)\$\?/,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        return `2*${parsed?.[3]}+${Number(parsed?.[1]) + Number(parsed?.[2])}`;
      }
      if (problem.patternId === "chain-rule-point" && problem.prompt.includes(")^3")) {
        const parsed = problem.prompt.match(
          /If \$f\(x\) = \(x\^2 \+ (\d+)\)\^3\$, what is \$f'\((\d+)\)\$\?/,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const k = Number(parsed?.[1]);
        const at = Number(parsed?.[2]);
        return `6*${at}*${at * at + k}^2`;
      }
      if (problem.patternId === "chain-rule-point") {
        const parsed = problem.prompt.match(
          /If \$f\(x\) = \(x\^2 \+ (\d+)\)\^2\$, what is \$f'\((\d+)\)\$\?/,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const k = Number(parsed?.[1]);
        const at = Number(parsed?.[2]);
        return `4*${at}*${at * at + k}`;
      }
      if (problem.patternId === "power-rule-at-point") {
        const parsed = problem.prompt.match(
          /If \$f\(x\) = (\d*)x\^\{(\d+)\}\$, what is \$f'\((\d+)\)\$\?/,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const coeff = parsed?.[1] ? Number(parsed[1]) : 1;
        const power = Number(parsed?.[2]);
        const at = Number(parsed?.[3]);
        return `${coeff * power}*${at}^${power - 1}`;
      }
      if (problem.patternId === "definite-power") {
        const parsed = problem.prompt.match(
          /Evaluate \$\\int_\{0\}\^\{(\d+)\} (\d*)x(?:\^\{(\d+)\})?\\,dx\$\./,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const bound = Number(parsed?.[1]);
        const coeff = parsed?.[2] ? Number(parsed[2]) : 1;
        const power = parsed?.[3] ? Number(parsed[3]) : 1;
        if (problem.difficulty === 1) return `${bound}^2/2`;
        return `${coeff === 1 ? "" : `${coeff}*`}${bound}^${power + 1}/${power + 1}`;
      }
      if (problem.patternId === "definite-power-bounds") {
        const parsed = problem.prompt.match(
          /Evaluate \$\\int_\{1\}\^\{(\d+)\} (\d+)x(?:\^\{(\d+)\})?\\,dx\$\./,
        );
        expect(parsed, problem.prompt).toBeTruthy();
        const power = parsed?.[3] ? Number(parsed[3]) : 1;
        return `${parsed?.[1]}^${power + 1}-1`;
      }
      const parsed = problem.prompt.match(
        /Evaluate \$\\int_\{(\d+)\}\^\{(\d+)\} (\d+)x(?:\^(\d+))?\\,dx\$/,
      );
      expect(parsed, problem.prompt).toBeTruthy();
      const lower = Number(parsed?.[1]);
      const upper = Number(parsed?.[2]);
      const power = parsed?.[4] ? Number(parsed[4]) : 1;
      return `${upper}^${power + 1}-${lower}^${power + 1}`;
    }

    const specs = [
      { nodeId: "derivatives-power-chain", patternId: "product-rule-point", level: 3 as const },
      { nodeId: "derivatives-power-chain", patternId: "chain-rule-point", level: 2 as const },
      { nodeId: "derivatives-power-chain", patternId: "chain-rule-point", level: 3 as const },
      { nodeId: "derivatives-power-chain", patternId: "power-rule-at-point", level: 2 as const },
      { nodeId: "definite-integrals", patternId: "definite-power", level: 1 as const },
      { nodeId: "definite-integrals", patternId: "definite-power", level: 2 as const },
      { nodeId: "definite-integrals", patternId: "definite-power-bounds", level: 3 as const },
      { nodeId: "definite-integrals", patternId: "ftc-both-bounds", level: 2 as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip?.answer, label).toBe(expectedSlip(problem));
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers),
          label,
        ).toBe(true);
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 19000 + seed * 13 + spec.level);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }

    for (let seed = 1; seed <= 12; seed += 1) {
      for (const level of [1, 2] as const) {
        const monomial = generateProblem("derivatives-power-chain", seed, level, "power-rule");
        const label = `power-rule d${level} seed ${seed}`;
        expect(monomial.patternId, label).toBe("power-rule");
        expect(monomial.formatConstraint, label).toBeUndefined();
      }
      const quotient = generateProblem("derivatives-power-chain", seed, 3, "quotient-rule-point");
      expect(quotient.patternId, `quotient-rule-point seed ${seed}`).toBe("quotient-rule-point");
      expect(quotient.formatConstraint, `quotient-rule-point seed ${seed}`).toBeUndefined();
      const substituted = generateProblem("definite-integrals", seed, 3, "u-sub-linear");
      expect(substituted.patternId, `u-sub-linear seed ${seed}`).toBe("u-sub-linear");
      expect(substituted.formatConstraint, `u-sub-linear seed ${seed}`).toBeUndefined();
      const difference = generateProblem("derivatives-power-chain", seed, 2, "difference-quotient");
      expect(difference.patternId, `difference-quotient seed ${seed}`).toBe("difference-quotient");
      expect(difference.formatConstraint, `difference-quotient seed ${seed}`).toBe("canceled-quotient");
    }
  }, 20_000);

  it("requires an evaluated decimal on every decimal-place-ops builder", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const levels = [1, 2, 3, undefined] as const;
    const evaluatedDecimalPatterns = new Set([
      "decimal-add-tenths",
      "decimal-align-add",
      "decimal-place-multiply",
      "decimal-multiply-places",
      "circle-area",
      "circle-circumference",
      "circle-area-from-diameter",
      "cylinder-volume",
      "percent-off-ten",
      "percent-discount",
      "percent-increase",
    ]);
    const nodesWithEvaluatedDecimal = new Set([
      "decimal-place-ops",
      "circles",
      "surface-area-volume",
      "percent-change",
    ]);
    let otherNodes = 0;
    for (const node of KNOWLEDGE_GRAPH) {
      for (const level of levels) {
        const other = generateProblem(node.id, 19, level);
        const label = `${node.id} d${level ?? "omitted"} ${other.patternId}`;
        if (evaluatedDecimalPatterns.has(other.patternId ?? "")) {
          expect(other.formatConstraint, label).toBe("evaluated-decimal");
        } else {
          expect(other.formatConstraint, label).not.toBe("evaluated-decimal");
        }
      }
      if (!nodesWithEvaluatedDecimal.has(node.id)) otherNodes += 1;
    }
    expect(otherNodes).toBe(59);

    const coreByLevel = new Map<string, Set<string>>();
    for (const level of levels) {
      const key = level === undefined ? "omitted" : String(level);
      coreByLevel.set(key, new Set());
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("decimal-place-ops", seed, level);
        const label = `decimal-place-ops d${key} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("decimal-add-tenths");
        if (level === 3) expect(problem.patternId, label).toBe("decimal-multiply-places");
        if (level === 2 || level === undefined) {
          expect(["decimal-align-add", "decimal-place-multiply"], label).toContain(problem.patternId);
          coreByLevel.get(key)!.add(problem.patternId ?? "");
        }
        expect(problem.formatConstraint, label).toBe("evaluated-decimal");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated decimal");
        expect(cue, label).not.toMatch(/\d/);
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip, label).toBeTruthy();
        expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
        expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
        expectCleanMath(slip?.diagnosis ?? "");
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
          true,
        );
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 14000 + seed * 11 + (level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-decimal");
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
    expect([...(coreByLevel.get("2") ?? [])].sort()).toEqual([
      "decimal-align-add",
      "decimal-place-multiply",
    ]);
    expect([...(coreByLevel.get("omitted") ?? [])].sort()).toEqual([
      "decimal-align-add",
      "decimal-place-multiply",
    ]);
  }, 20_000);

  it("requires an evaluated result on every percent-basics and percent-change builder", () => {
    function expectedUnevaluated(problem: GeneratedProblem): string {
      const ofWhole = problem.prompt.match(/What is \$(\d+)\\%\$ of \$(\d+)\$\?/);
      if (problem.patternId === "percent-of-friendly" && ofWhole?.[1] && ofWhole[2]) {
        return Number(ofWhole[1]) === 50 ? `${ofWhole[2]}/2` : `${ofWhole[2]}/10`;
      }
      if (problem.patternId === "percent-of-whole" && ofWhole?.[1] && ofWhole[2]) {
        return `(${ofWhole[1]}/100)*${ofWhole[2]}`;
      }
      const missing = problem.prompt.match(/\$(\d+)\$ is \$(\d+)\\%\$ of what number\?/);
      if (problem.patternId === "percent-missing-whole" && missing?.[1] && missing[2]) {
        return `${missing[1]}*100/${missing[2]}`;
      }
      const off = problem.prompt.match(/A \$\\\$(\d+)\$ item is \$(\d+)\\%\$ off/);
      if (
        (problem.patternId === "percent-off-ten" || problem.patternId === "percent-discount") &&
        off?.[1] &&
        off[2]
      ) {
        const price = Number(off[1]);
        const disc = Number(off[2]);
        return `${price}-${(price * disc) / 100}`;
      }
      const raised = problem.prompt.match(/A \$\\\$(\d+)\$ item increases by \$(\d+)\\%\$/);
      if (problem.patternId === "percent-increase" && raised?.[1] && raised[2]) {
        const price = Number(raised[1]);
        const pct = Number(raised[2]);
        return `${price}+${(price * pct) / 100}`;
      }
      return "";
    }

    const levels = [1, 2, 3, undefined] as const;
    const seen = {
      "percent-basics": new Set<string>(),
      "percent-change": new Set<string>(),
    };
    let sawDecimalSale = false;

    for (const nodeId of ["percent-basics", "percent-change"] as const) {
      for (const level of levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          seen[nodeId].add(problem.patternId ?? "");
          if (level === 1) {
            expect(problem.patternId, label).toBe(
              nodeId === "percent-basics" ? "percent-of-friendly" : "percent-off-ten",
            );
          }
          if (level === 3) {
            expect(problem.patternId, label).toBe(
              nodeId === "percent-basics" ? "percent-missing-whole" : "percent-increase",
            );
          }
          if (level === 2 || level === undefined) {
            expect(problem.patternId, label).toBe(
              nodeId === "percent-basics" ? "percent-of-whole" : "percent-discount",
            );
          }

          const integerNode = nodeId === "percent-basics";
          expect(problem.formatConstraint, label).toBe(
            integerNode ? "evaluated-integer" : "evaluated-decimal",
          );
          const cue = describeExpectedFormat(problem);
          expect(cue, label).toBe(integerNode ? "Format: evaluated number" : "Format: evaluated decimal");
          expect(cue, label).not.toMatch(/\d/);
          const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
          expect(slip?.answer, label).toBe(expectedUnevaluated(problem));
          expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
          expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
          expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
          expectCleanMath(slip?.diagnosis ?? "");
          expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
            true,
          );
          expect(
            checkMathAnswer(
              slip?.answer ?? "",
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            label,
          ).toBe(false);
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "expression-left-unevaluated",
          );
          if (!integerNode) {
            if (problem.answer.includes(".")) sawDecimalSale = true;
            expect(problem.acceptableAnswers, label).toContain(`$${problem.answer}`);
            expect(
              checkMathAnswer(
                `$${problem.answer}`,
                problem.answer,
                problem.acceptableAnswers,
                problem.formatConstraint,
              ),
              `${label} $${problem.answer}`,
            ).toBe(true);
          }
          const siblings = (problem.mistakePatterns ?? []).filter(
            (item) => item.id !== "expression-left-unevaluated",
          );
          expect(siblings.length, label).toBeGreaterThan(0);
          for (const mistake of siblings) {
            expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
          }
          const twin = generateFreshTwin(problem, 15000 + seed * 17 + (level ?? 0) + nodeId.length);
          expect(twin.formatConstraint, label).toBe(problem.formatConstraint);
          expect(twin.patternId, label).toBe(problem.patternId);
          expect(twin.prompt, label).not.toBe(problem.prompt);
        }
      }
    }

    expect(sawDecimalSale).toBe(true);
    expect([...(seen["percent-basics"] ?? [])].sort()).toEqual([
      "percent-missing-whole",
      "percent-of-friendly",
      "percent-of-whole",
    ]);
    expect([...(seen["percent-change"] ?? [])].sort()).toEqual([
      "percent-discount",
      "percent-increase",
      "percent-off-ten",
    ]);
  }, 20_000);

  it("requires an evaluated decimal on every pi approximation builder", () => {
    function productFromPrompt(patternId: string, prompt: string): string {
      if (patternId === "circle-area" || patternId === "circle-circumference") {
        const radius = prompt.match(/radius \$r = (\d+)\$/);
        expect(radius, prompt).toBeTruthy();
        const r = radius?.[1];
        return patternId === "circle-area" ? `3.14*${r}*${r}` : `2*3.14*${r}`;
      }
      if (patternId === "circle-area-from-diameter") {
        const diameter = prompt.match(/diameter \$(\d+)\$/);
        expect(diameter, prompt).toBeTruthy();
        const radius = Number(diameter?.[1]) / 2;
        return `3.14*${radius}*${radius}`;
      }
      const cylinder = prompt.match(/radius \$(\d+)\$ and height \$(\d+)\$/);
      expect(cylinder, prompt).toBeTruthy();
      return `3.14*${cylinder?.[1]}*${cylinder?.[1]}*${cylinder?.[2]}`;
    }

    const specs = [
      { nodeId: "circles", patternId: "circle-area", levels: [2, undefined] as const },
      { nodeId: "circles", patternId: "circle-circumference", levels: [2, undefined] as const },
      { nodeId: "circles", patternId: "circle-area-from-diameter", levels: [3] as const },
      { nodeId: "surface-area-volume", patternId: "cylinder-volume", levels: [2, undefined] as const },
    ];
    for (const spec of specs) {
      for (const level of spec.levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(spec.nodeId, seed, level, spec.patternId);
          const label = `${spec.patternId} d${level ?? "omitted"} seed ${seed}`;
          expect(problem.patternId, label).toBe(spec.patternId);
          expect(problem.formatConstraint, label).toBe("evaluated-decimal");
          if (spec.patternId === "cylinder-volume") {
            const drawn = problem.prompt.match(/radius \$(\d+)\$ and height \$(\d+)\$/);
            expect(drawn, label).toBeTruthy();
            expect(problem.diagram?.kind, label).toBe("cylinder");
            if (problem.diagram?.kind === "cylinder") {
              expect(problem.diagram.radius, label).toBe(drawn?.[1]);
              expect(problem.diagram.height, label).toBe(drawn?.[2]);
              expect(diagramLabels(problem.diagram), label).not.toContain(problem.answer);
            }
            assertCleanDiagram(problem);
          } else {
            expect(problem.diagram?.kind, label).toBe("circle");
          }
          const cue = describeExpectedFormat(problem);
          expect(cue, label).toBe("Format: evaluated decimal");
          expect(cue, label).not.toMatch(/\d/);
          const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
          expect(slip?.answer, label).toBe(productFromPrompt(spec.patternId, problem.prompt));
          expect(slip?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
          expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
          expect(slip?.diagnosis ?? "", label).not.toContain(problem.answer);
          expectCleanMath(slip?.diagnosis ?? "");
          expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(
            true,
          );
          expect(
            checkMathAnswer(
              slip?.answer ?? "",
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            label,
          ).toBe(false);
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "expression-left-unevaluated",
          );
          const siblings = (problem.mistakePatterns ?? []).filter(
            (item) => item.id !== "expression-left-unevaluated",
          );
          expect(siblings.length, label).toBeGreaterThan(0);
          for (const mistake of siblings) {
            expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
          }
          const twin = generateFreshTwin(problem, 15000 + seed * 11 + (level ?? 0));
          expect(twin.formatConstraint, label).toBe("evaluated-decimal");
          expect(twin.patternId, label).toBe(problem.patternId);
          expect(twin.prompt, label).not.toBe(problem.prompt);
        }
      }
    }

    const plain = [
      { nodeId: "circles", patternId: "circle-diameter", level: 1 as const },
      { nodeId: "surface-area-volume", patternId: "cube-volume", level: 1 as const },
      { nodeId: "surface-area-volume", patternId: "prism-volume", level: 2 as const },
      { nodeId: "surface-area-volume", patternId: "prism-surface-area", level: 2 as const },
      { nodeId: "surface-area-volume", patternId: "prism-missing-height", level: 3 as const },
    ];
    for (const spec of plain) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        if (spec.patternId === "circle-diameter") {
          expect(problem.diagram?.kind, label).toBe("circle");
        }
      }
    }
  }, 20_000);

  it("requires an evaluated integer on the mixed geometry and stats builders", () => {
    function expectedSlip(problem: GeneratedProblem): string {
      const prompt = problem.prompt;
      if (problem.patternId === "circle-diameter") {
        const radius = prompt.match(/radius \$(\d+)\$/);
        expect(radius, prompt).toBeTruthy();
        return `2*${radius?.[1]}`;
      }
      if (problem.patternId === "stats-mean-three") {
        const values = prompt.match(/\$(\d+), (\d+), (\d+)\$/);
        expect(values, prompt).toBeTruthy();
        const sum = Number(values?.[1]) + Number(values?.[2]) + Number(values?.[3]);
        return `${sum}/3`;
      }
      if (problem.patternId === "stats-mean-four") {
        const values = prompt.match(/\$(\d+), (\d+), (\d+), (\d+)\$/);
        expect(values, prompt).toBeTruthy();
        const sum =
          Number(values?.[1]) + Number(values?.[2]) + Number(values?.[3]) + Number(values?.[4]);
        return `${sum}/4`;
      }
      if (problem.patternId === "horizontal-distance" || problem.patternId === "coordinate-distance") {
        const points = prompt.match(/\$\((\d+), (\d+)\)\$ and \$\((\d+), (\d+)\)\$/);
        expect(points, prompt).toBeTruthy();
        const x1 = Number(points?.[1]);
        const y1 = Number(points?.[2]);
        const x2 = Number(points?.[3]);
        const y2 = Number(points?.[4]);
        if (problem.patternId === "horizontal-distance") return `${x2}-${x1}`;
        const dx = x2 - x1;
        const dy = y2 - y1;
        return `sqrt(${dx}*${dx}+${dy}*${dy})`;
      }
      if (problem.patternId === "cube-volume") {
        const side = prompt.match(/side length \$(\d+)\$/);
        expect(side, prompt).toBeTruthy();
        return `${side?.[1]}^3`;
      }
      if (problem.patternId === "prism-missing-height") {
        const prism = prompt.match(/volume \$(\d+)\$, length \$(\d+)\$, and width \$(\d+)\$/);
        expect(prism, prompt).toBeTruthy();
        const volume = Number(prism?.[1]);
        const base = Number(prism?.[2]) * Number(prism?.[3]);
        return `${volume}/${base}`;
      }
      if (problem.patternId === "trig-cosine-side") {
        const hypS = prompt.match(/hypotenuse \$(\d+)\$/);
        const ratio = prompt.match(/\\frac\{(\d+)\}\{(\d+)\}/);
        expect(hypS, prompt).toBeTruthy();
        expect(ratio, prompt).toBeTruthy();
        return `(${ratio?.[1]}/${ratio?.[2]})*${hypS?.[1]}`;
      }
      if (problem.patternId === "prism-volume" || problem.patternId === "prism-surface-area") {
        const edges = prompt.match(/\$(\d+)\$ by \$(\d+)\$ by \$(\d+)\$/);
        expect(edges, prompt).toBeTruthy();
        const l = Number(edges?.[1]);
        const w = Number(edges?.[2]);
        const h = Number(edges?.[3]);
        if (problem.patternId === "prism-volume") return `${l}*${w}*${h}`;
        return `2*(${l * w}+${l * h}+${w * h})`;
      }
      const short = prompt.match(/is \$(\d+)\$/);
      expect(problem.patternId, prompt).toBe("trig-thirty-sixty-hypotenuse");
      expect(short, prompt).toBeTruthy();
      return `2*${short?.[1]}`;
    }

    const specs = [
      { nodeId: "circles", patternId: "circle-diameter", level: 1 as const },
      { nodeId: "stats-probability", patternId: "stats-mean-three", level: 1 as const },
      { nodeId: "stats-probability", patternId: "stats-mean-four", level: 2 as const },
      { nodeId: "distance-midpoint", patternId: "horizontal-distance", level: 1 as const },
      { nodeId: "distance-midpoint", patternId: "coordinate-distance", level: 2 as const },
      { nodeId: "surface-area-volume", patternId: "cube-volume", level: 1 as const },
      { nodeId: "surface-area-volume", patternId: "prism-volume", level: 2 as const },
      { nodeId: "surface-area-volume", patternId: "prism-surface-area", level: 2 as const },
      { nodeId: "surface-area-volume", patternId: "prism-missing-height", level: 3 as const },
      { nodeId: "right-triangle-trig", patternId: "trig-thirty-sixty-hypotenuse", level: 2 as const },
      { nodeId: "right-triangle-trig", patternId: "trig-cosine-side", level: 3 as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const cue = describeExpectedFormat(problem);
        expect(cue, label).toBe("Format: evaluated number");
        expect(cue, label).not.toMatch(/\d/);
        const ans = problem.answer;
        for (const accepted of [ans, `x = ${ans}`]) {
          expect(
            checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        const slip = problem.mistakePatterns?.[0];
        expect(slip?.id, label).toBe("expression-left-unevaluated");
        expect(slip?.answer, label).toBe(expectedSlip(problem));
        expect(checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", ans, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = (problem.mistakePatterns ?? []).filter(
          (item) => item.id !== "expression-left-unevaluated",
        );
        expect(siblings.length, label).toBeGreaterThan(0);
        for (const mistake of siblings) {
          expect(
            checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }
        const twin = generateFreshTwin(problem, 52000 + seed * 17 + spec.level);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  }, 20_000);

  it("requires a factored product on every factoring-quadratics builder", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      if (node.id === "polynomial-operations") continue;
      for (const level of levels) {
        const other = generateProblem(node.id, 7, level);
        const label = `${node.id} d${level ?? "omitted"}`;
        expect(other.formatConstraint, label).not.toBe("expanded-polynomial");
        if (node.id === "factoring-quadratics") continue;
        expect(other.formatConstraint, label).not.toBe("factored-product");
      }
    }

    for (let seed = 1; seed <= 24; seed += 1) {
      const warm = generateProblem("polynomial-operations", seed, 1);
      expect(warm.patternId, `d1 seed ${seed}`).toBe("poly-add");
      expect(warm.formatConstraint, `d1 seed ${seed}`).toBeUndefined();
    }
    for (let seed = 1; seed <= 24; seed += 1) {
      const hard = generateProblem("polynomial-operations", seed, 3);
      expect(hard.patternId, `d3 seed ${seed}`).toBe("poly-expand-nonmonic");
      expect(hard.formatConstraint, `d3 seed ${seed}`).toBe("expanded-polynomial");
    }
    for (const level of [2, undefined] as const) {
      for (const patternId of ["poly-add", "poly-expand"] as const) {
        for (let seed = 1; seed <= 24; seed += 1) {
          const problem = generateProblem("polynomial-operations", seed, level, patternId);
          const label = `polynomial-operations d${level ?? "omitted"} ${patternId} seed ${seed}`;
          expect(problem.patternId, label).toBe(patternId);
          expect(problem.formatConstraint, label).toBe(
            patternId === "poly-expand" ? "expanded-polynomial" : undefined,
          );
        }
      }
    }

    for (const level of levels) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem = generateProblem("factoring-quadratics", seed, level);
        const label = `d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        const unfactored = unfactoredFromPrompt(problem.prompt);
        const reordered = reorderedUnfactored(unfactored);
        expect(problem.formatConstraint, label).toBe("factored-product");
        expect(describeExpectedFormat(problem), label).toBe("Format: factored product");
        expect(problem.mistakePatterns?.[0]?.id, label).toBe("left-unfactored");
        expect(problem.mistakePatterns?.[0]?.answer, label).toBe(unfactored);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        for (const accepted of problem.acceptableAnswers) {
          expect(
            checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
        }
        expect(
          checkMathAnswer(unfactored, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(checkMathAnswer(unfactored, problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(reordered, label).not.toBe(unfactored);
        if (/^x\^2 \+ (\d+)x \+ (\d+)$/.test(unfactored)) {
          const parts = unfactored.match(/^x\^2 \+ (\d+)x \+ (\d+)$/);
          expect(reordered, label).toBe(`${parts?.[1]}x + x^2 + ${parts?.[2]}`);
        }
        expect(diagnoseMistake(problem, unfactored)?.patternId, label).toBe("left-unfactored");
        expect(diagnoseMistake(problem, reordered)?.patternId, label).toBe("left-unfactored");
        expectCleanMath(diagnoseMistake(problem, unfactored)?.diagnosis ?? "");
        expectCleanMath(diagnoseMistake(problem, reordered)?.diagnosis ?? "");

        for (const mistake of problem.mistakePatterns ?? []) {
          if (mistake.id === "left-unfactored") continue;
          expect(
            checkMathAnswer(mistake.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
        }

        const twin = generateFreshTwin(problem, 5000 + seed * 10 + (level ?? 0));
        expect(twin.patternId, label).toBe(problem.patternId);
        expect(twin.formatConstraint, label).toBe("factored-product");
        expect(twin.prompt, label).not.toBe(problem.prompt);
      }
    }
  });

  it("requires an expanded polynomial when a product must be expanded", () => {
    for (const level of [2, undefined] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem = generateProblem("polynomial-operations", seed, level, "poly-expand");
        expectExpandedProduct(
          problem,
          `poly-expand d${level ?? "omitted"} seed ${seed}`,
          6000 + seed * 10 + (level ?? 0),
        );
      }
    }
    for (let seed = 1; seed <= 24; seed += 1) {
      const problem = generateProblem("polynomial-operations", seed, 3);
      expect(problem.patternId, `d3 seed ${seed}`).toBe("poly-expand-nonmonic");
      expectExpandedProduct(problem, `poly-expand-nonmonic d3 seed ${seed}`, 7000 + seed);
    }
  });

  it("requires a factored product for a difference of squares", () => {
    function expectFactoredDifference(problem: GeneratedProblem, label: string, twinSeed: number) {
      expect(problem.patternId, label).toBe("poly-difference-of-squares");
      expect(problem.formatConstraint, label).toBe("factored-product");
      expect(describeExpectedFormat(problem), label).toBe("Format: factored product");
      const unfactored = unfactoredFromPrompt(problem.prompt);
      const square = unfactored.match(/^x\^2 - (\d+)$/);
      expect(square, label).toBeTruthy();
      const nSquared = Number(square?.[1]);
      const n = Math.sqrt(nSquared);
      expect(Number.isInteger(n), label).toBe(true);
      const reordered = `-${nSquared} + x^2`;
      const starred = `(x - ${n})*(x + ${n})`;
      const swapped = `(x + ${n})(x - ${n})`;
      expect(
        checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        label,
      ).toBe(true);
      for (const accepted of problem.acceptableAnswers) {
        expect(
          checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${accepted}`,
        ).toBe(true);
      }
      for (const accepted of [starred, swapped, `(x+${n})*(x-${n})`]) {
        expect(
          checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${accepted}`,
        ).toBe(true);
      }
      for (const attempt of [
        unfactored,
        reordered,
        `(x-${n})(x-${n})`,
        `(x - ${n})(x - ${n})`,
        `(x-${n})^2`,
        `(x - ${n})^2`,
        `(x^2-${nSquared})`,
        `(${unfactored})`,
        `1(x^2-${nSquared})`,
        `1(${unfactored})`,
      ]) {
        expect(
          checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${attempt}`,
        ).toBe(false);
      }
      expect(checkMathAnswer(unfactored, problem.answer, problem.acceptableAnswers), label).toBe(true);
      expect(checkMathAnswer(reordered, problem.answer, problem.acceptableAnswers), label).toBe(true);
      expect(problem.mistakePatterns?.map((item) => item.id), label).toEqual([
        "left-unfactored",
        "poly-same-sign-factors",
      ]);
      expect(problem.mistakePatterns?.[0]?.answer, label).toBe(unfactored);
      const diagnosis = problem.mistakePatterns?.[0]?.diagnosis ?? "";
      expect(diagnosis, label).toBe(
        `That is still $${unfactored}$. Factor it into a product of factors.`,
      );
      expect(diagnosis, label).not.toContain(problem.answer);
      expect(diagnosis, label).not.toMatch(/\(x\s*[+-]/);
      const diagnosed = diagnoseMistake(problem, unfactored);
      expect(diagnosed?.patternId, label).toBe("left-unfactored");
      expect(diagnosed?.diagnosis, label).toBe(diagnosis);
      expectCleanMath(diagnosed?.diagnosis ?? "");
      const reorderedDiagnosis = diagnoseMistake(problem, reordered);
      expect(reorderedDiagnosis?.patternId, label).toBe("left-unfactored");
      expect(reorderedDiagnosis?.diagnosis, label).not.toContain(problem.answer);
      expect(reorderedDiagnosis?.diagnosis, label).not.toMatch(/\(x\s*[+-]/);
      expectCleanMath(reorderedDiagnosis?.diagnosis ?? "");
      const sameSign = problem.mistakePatterns?.find((item) => item.id === "poly-same-sign-factors");
      expect(sameSign?.answer, label).toBe(`(x-${n})(x-${n})`);
      expect(
        checkMathAnswer(
          sameSign?.answer ?? "",
          problem.answer,
          problem.acceptableAnswers,
          problem.formatConstraint,
        ),
        label,
      ).toBe(false);
      expect(diagnoseMistake(problem, sameSign?.answer ?? "")?.patternId, label).toBe(
        "poly-same-sign-factors",
      );
      expectCleanMath(sameSign?.diagnosis ?? "");
      const twin = generateFreshTwin(problem, twinSeed);
      expect(twin.patternId, label).toBe(problem.patternId);
      expect(twin.formatConstraint, label).toBe("factored-product");
      expect(twin.prompt, label).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 24; seed += 1) {
      const problem = generateProblem(
        "polynomial-operations",
        seed,
        2,
        "poly-difference-of-squares",
      );
      expectFactoredDifference(problem, `d2 seed ${seed}`, 8000 + seed);
    }

    const seen = new Set<string>();
    let omittedHits = 0;
    for (let seed = 1; seed <= 48; seed += 1) {
      const problem = generateProblem("polynomial-operations", seed);
      seen.add(problem.patternId ?? "");
      if (problem.patternId === "poly-add") {
        expect(problem.formatConstraint, `omitted seed ${seed} poly-add`).toBeUndefined();
        continue;
      }
      if (problem.patternId === "poly-expand") {
        expect(problem.formatConstraint, `omitted seed ${seed} poly-expand`).toBe("expanded-polynomial");
        continue;
      }
      expect(problem.patternId, `omitted seed ${seed}`).toBe("poly-difference-of-squares");
      omittedHits += 1;
      expectFactoredDifference(problem, `omitted seed ${seed}`, 9000 + seed);
    }
    expect(omittedHits).toBeGreaterThan(0);
    expect([...seen].sort()).toEqual(["poly-add", "poly-difference-of-squares", "poly-expand"]);
  });

  function unsimplifiedComplexAttempts(problem: GeneratedProblem): string[] {
    if (problem.patternId === "complex-scale") {
      const match = problem.prompt.match(/Write \$(\d+)\((\d+) \+ (\d+)i\)\$ in the form \$a \+ bi\$\./);
      if (!match) throw new Error(`Unparsed scale prompt: ${problem.prompt}`);
      const copy = `${match[1]}(${match[2]} + ${match[3]}i)`;
      expect(problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified")?.answer).toBe(
        copy,
      );
      expect(
        problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified")?.diagnosis,
      ).toBe(
        `The factor $${match[1]}$ is still outside the parentheses. Distribute it across both the real and imaginary parts.`,
      );
      return [copy];
    }
    if (problem.patternId === "complex-multiply") {
      const match = problem.prompt.match(
        /Write \$\((\d+) \+ (\d+)i\)\((\d+) \+ (\d+)i\)\$ in the form \$a \+ bi\$\./,
      );
      if (!match) throw new Error(`Unparsed multiply prompt: ${problem.prompt}`);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      const d = Number(match[4]);
      const copy = `(${a} + ${b}i)(${c} + ${d}i)`;
      expect(problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified")?.answer).toBe(
        copy,
      );
      return [copy, `${a * c} + ${a * d + b * c}i + ${b * d}i^2`];
    }
    if (problem.patternId === "complex-add") {
      const match = problem.prompt.match(/^Add \$\(([^()]*)\) \+ \(([^()]*)\)\$\.$/);
      if (!match) throw new Error(`Unparsed add prompt: ${problem.prompt}`);
      const copy = `(${match[1]}) + (${match[2]})`;
      expect(problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified")?.answer).toBe(
        copy,
      );
      return [copy];
    }
    if (problem.patternId === "complex-conjugate-product") {
      const match = problem.prompt.match(
        /Write \$\((\d+) \+ (\d+)i\)\((\d+) - (\d+)i\)\$ as a real number\./,
      );
      if (!match) throw new Error(`Unparsed conjugate prompt: ${problem.prompt}`);
      expect(match[1]).toBe(match[3]);
      expect(match[2]).toBe(match[4]);
      const real = Number(match[1]);
      const imag = Number(match[2]);
      const copy = `(${real} + ${imag}i)(${real} - ${imag}i)`;
      expect(problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified")?.answer).toBe(
        copy,
      );
      return [copy, `${real * real} - ${imag * imag}i^2`, `${real * real}-${imag * imag}i^2`];
    }
    throw new Error(`Unexpected complex pattern ${problem.patternId}`);
  }

  function expectStandardComplex(problem: GeneratedProblem, label: string, twinSeed: number) {
    expect(problem.formatConstraint, label).toBe("standard-complex");
    const cue = describeExpectedFormat(problem);
    expect(cue, label).toBe("Format: standard form");
    expect(cue, label).not.toMatch(/\d/);
    expect(
      checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      label,
    ).toBe(true);
    for (const accepted of problem.acceptableAnswers) {
      expect(
        checkMathAnswer(accepted, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        `${label} ${accepted}`,
      ).toBe(true);
      expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
    }
    expect(diagnoseMistake(problem, problem.answer), label).toBeNull();

    const slip = problem.mistakePatterns?.find((item) => item.id === "complex-left-unsimplified");
    expect(slip, label).toBeTruthy();
    const compactSlip = (slip?.answer ?? "").replace(/\s+/g, "");
    expect(compactSlip, label).not.toBe("");
    expect(compactSlip, label).not.toBe(problem.answer.replace(/\s+/g, ""));
    expectCleanMath(slip?.diagnosis ?? "");

    for (const mistake of problem.mistakePatterns ?? []) {
      expect(
        checkMathAnswer(mistake.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        `${label} ${mistake.id} ${mistake.answer}`,
      ).toBe(false);
      if (mistake.id === "complex-left-unsimplified") continue;
      expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(mistake.id);
      expectCleanMath(mistake.diagnosis);
    }

    for (const attempt of unsimplifiedComplexAttempts(problem)) {
      expect(
        checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        `${label} constrained ${attempt}`,
      ).toBe(false);
      expect(
        checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers),
        `${label} unconstrained ${attempt}`,
      ).toBe(true);
      const diagnosed = diagnoseMistake(problem, attempt);
      expect(diagnosed?.patternId, `${label} ${attempt}`).toBe("complex-left-unsimplified");
      expectCleanMath(diagnosed?.diagnosis ?? "");
    }

    const twin = generateFreshTwin(problem, twinSeed);
    expect(twin.patternId, label).toBe(problem.patternId);
    expect(twin.formatConstraint, label).toBe("standard-complex");
    expect(twin.prompt, label).not.toBe(problem.prompt);
  }

  it("requires standard form on every complex-numbers builder", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    const levels = [1, 2, 3, undefined] as const;
    for (const node of KNOWLEDGE_GRAPH) {
      if (node.id === "complex-numbers") continue;
      for (const level of levels) {
        const other = generateProblem(node.id, 7, level);
        expect(other.formatConstraint, `${node.id} d${level ?? "omitted"}`).not.toBe("standard-complex");
      }
    }

    const seen = new Map<string, Set<string>>();
    for (const level of levels) {
      const key = level === undefined ? "omitted" : String(level);
      seen.set(key, new Set());
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem =
          level === undefined
            ? generateProblem("complex-numbers", seed)
            : generateProblem("complex-numbers", seed, level);
        const label = `complex-numbers d${key} seed ${seed} ${problem.patternId}`;
        if (level === 1) expect(problem.patternId, label).toBe("complex-scale");
        else if (level === 3) expect(problem.patternId, label).toBe("complex-conjugate-product");
        else expect(["complex-add", "complex-multiply"], label).toContain(problem.patternId);
        seen.get(key)!.add(problem.patternId ?? "");
        expectStandardComplex(problem, label, 11000 + seed * 10 + (level ?? 0));
      }
    }
    expect([...(seen.get("1") ?? [])]).toEqual(["complex-scale"]);
    expect([...(seen.get("3") ?? [])]).toEqual(["complex-conjugate-product"]);
    expect([...(seen.get("2") ?? [])].sort()).toEqual(["complex-add", "complex-multiply"]);
    expect([...(seen.get("omitted") ?? [])].sort()).toEqual(["complex-add", "complex-multiply"]);
  }, 30_000);

  it("writes a unit coefficient as x instead of 1x", () => {
    for (let seed = 1; seed <= 24; seed += 1) {
      const warm = generateProblem("function-composition-inverses", seed, 1);
      expect(warm.patternId, `compose ${seed}`).toBe("compose-shifts");
      expect(warm.answer, warm.answer).toMatch(/^x \+ [1-9]\d*$/);
      expect(warm.prompt).not.toMatch(/1x/);
      expect(warm.answer).not.toMatch(/1x/);
      for (const choice of warm.choices) expect(choice).not.toMatch(/1x/);
      const total = Number(warm.answer.slice(4));
      expect(checkMathAnswer(`1x + ${total}`, warm.answer, warm.acceptableAnswers)).toBe(true);
      expect(checkMathAnswer(`1x+${total}`, warm.answer, warm.acceptableAnswers)).toBe(true);
      expect(checkMathAnswer(`-x + ${total}`, warm.answer, warm.acceptableAnswers)).toBe(false);

      const line = generateProblem("graphing-lines", seed, 1);
      expect(line.answer).not.toMatch(/1x/);
      expect(line.prompt).not.toMatch(/1x/);
      expect(line.answer).toMatch(/^(?:[2-9]\d*x|x) \+ [1-9]\d*$/);
    }
  });

  it("requires a simplified fraction on Tier 2 fraction builders and an evaluated numerator", () => {
    const levels = [1, 2, 3, undefined] as const;
    const fractionNodes = [
      "fraction-meaning",
      "fraction-add-sub",
      "fraction-mul-div",
      "fractions-decimals-conv",
    ] as const;
    const simplifiedPatterns = new Set([
      "simplify-fraction-easy",
      "simplify-fraction",
      "fraction-add-same",
      "fraction-add-unlike",
      "fraction-sub-unlike",
      "fraction-multiply-unit",
      "fraction-multiply",
      "fraction-divide",
      "fraction-divide-reciprocal",
      "decimal-to-fraction",
      "decimal-to-fraction-hundredths",
    ]);
    const decimalPatterns = new Set(["fraction-to-decimal-easy", "fraction-to-decimal"]);
    const unreducedDiagnosis =
      "That value is right, but the fraction is not in lowest terms. Divide the numerator and the denominator by their greatest common factor.";

    function expectSimplifiedFraction(problem: GeneratedProblem, label: string) {
      expect(simplifiedPatterns.has(problem.patternId ?? ""), label).toBe(true);
      expect(problem.formatConstraint, label).toBe("simplified-fraction");
      const cue = describeExpectedFormat(problem);
      expect(cue, label).toBe("Format: simplified fraction");
      expect(cue, label).not.toMatch(/\d/);
      expect(problem.acceptableAnswers, label).toEqual([problem.answer]);
      const slips = problem.mistakePatterns ?? [];
      expect(slips[0]?.id, label).toBe("fraction-left-unreduced");
      expect(slips[0]?.diagnosis, label).toBe(unreducedDiagnosis);
      expect(slips[0]?.diagnosis.length ?? 0, label).toBeGreaterThan(40);
      expect(slips[0]?.diagnosis ?? "", label).not.toMatch(/\d/);
      expect(slips[0]?.diagnosis ?? "", label).toMatch(/lowest terms/i);
      expectCleanMath(slips[0]?.diagnosis ?? "");
      expect(
        checkMathAnswer(slips[0]?.answer ?? "", problem.answer, problem.acceptableAnswers),
        label,
      ).toBe(true);
      expect(
        checkMathAnswer(
          slips[0]?.answer ?? "",
          problem.answer,
          problem.acceptableAnswers,
          problem.formatConstraint,
        ),
        label,
      ).toBe(false);
      expect(diagnoseMistake(problem, slips[0]?.answer ?? "")?.patternId, label).toBe(
        "fraction-left-unreduced",
      );
      const siblings = slips.slice(1);
      expect(siblings.length, label).toBeGreaterThan(0);
      for (const mistake of siblings) {
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          `${label} ${mistake.id}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
      }
      const twin = generateFreshTwin(problem, 12000 + label.length * 17);
      expect(twin.formatConstraint, label).toBe("simplified-fraction");
      expect(twin.patternId, label).toBe(problem.patternId);
    }

    function expectEvaluatedNumerator(problem: GeneratedProblem, label: string) {
      expect(problem.patternId, label).toBe("equivalent-numerator");
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      const cue = describeExpectedFormat(problem);
      expect(cue, label).toBe("Format: evaluated number");
      expect(cue, label).not.toMatch(/\d/);
      const missing = problem.prompt.match(/\\frac\{\?\}\{(\d+)\} = \\frac\{(\d+)\}\{(\d+)\}/);
      expect(missing, problem.prompt).toBeTruthy();
      const target = Number(missing?.[1]);
      const n = Number(missing?.[2]);
      const d = Number(missing?.[3]);
      expect(target % d, label).toBe(0);
      const expression = `${n}*${target / d}`;
      const ans = problem.answer;
      expect(ans, label).toBe(String(n * (target / d)));
      expect(problem.acceptableAnswers, label).toEqual([ans]);
      expect(problem.mistakePatterns?.[0]?.answer, label).toBe(expression);
      expect(problem.mistakePatterns?.[0]?.id, label).toBe("expression-left-unevaluated");
      for (const accepted of [ans, `(${ans})`, `x = ${ans}`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${accepted}`,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
      }
      for (const rejected of [expression, `${ans}.0`, `0${ans}`, `((${ans}))`]) {
        expect(
          checkMathAnswer(rejected, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${rejected}`,
        ).toBe(false);
      }
      expect(diagnoseMistake(problem, expression)?.patternId, label).toBe("expression-left-unevaluated");
      const twin = generateFreshTwin(problem, 13000 + label.length * 13);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
      expect(twin.patternId, label).toBe("equivalent-numerator");
    }

    const simplifiedSpecs = [
      { nodeId: "fraction-meaning", level: 1 as const, patternId: "simplify-fraction-easy" },
      { nodeId: "fraction-meaning", level: 2 as const, patternId: "simplify-fraction" },
      { nodeId: "fraction-meaning", level: undefined, patternId: "simplify-fraction" },
      { nodeId: "fraction-add-sub", level: 1 as const, patternId: "fraction-add-same" },
      { nodeId: "fraction-add-sub", level: 2 as const, patternId: "fraction-add-unlike" },
      { nodeId: "fraction-add-sub", level: undefined, patternId: "fraction-add-unlike" },
      { nodeId: "fraction-add-sub", level: 3 as const, patternId: "fraction-sub-unlike" },
      { nodeId: "fraction-mul-div", level: 1 as const, patternId: "fraction-multiply-unit" },
      { nodeId: "fraction-mul-div", level: 2 as const, patternId: "fraction-multiply" },
      { nodeId: "fraction-mul-div", level: undefined, patternId: "fraction-multiply" },
      { nodeId: "fraction-mul-div", level: 2 as const, patternId: "fraction-divide" },
      { nodeId: "fraction-mul-div", level: undefined, patternId: "fraction-divide" },
      { nodeId: "fraction-mul-div", level: 3 as const, patternId: "fraction-divide-reciprocal" },
      { nodeId: "fractions-decimals-conv", level: 2 as const, patternId: "decimal-to-fraction" },
      { nodeId: "fractions-decimals-conv", level: undefined, patternId: "decimal-to-fraction" },
      { nodeId: "fractions-decimals-conv", level: 3 as const, patternId: "decimal-to-fraction-hundredths" },
    ];
    for (const spec of simplifiedSpecs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expectSimplifiedFraction(problem, label);
      }
    }

    const numeratorSpecs = [
      { level: 3 as const, patternId: "equivalent-numerator" },
      { level: 2 as const, patternId: "equivalent-numerator" },
    ];
    for (const spec of numeratorSpecs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("fraction-meaning", seed, spec.level, spec.patternId);
        expectEvaluatedNumerator(problem, `equivalent-numerator d${spec.level} seed ${seed}`);
      }
    }

    const decimalSpecs = [
      { level: 1 as const, patternId: "fraction-to-decimal-easy" },
      { level: 2 as const, patternId: "fraction-to-decimal" },
      { level: undefined, patternId: "fraction-to-decimal" },
    ];
    for (const spec of decimalSpecs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("fractions-decimals-conv", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("decimal");
        expect(describeExpectedFormat(problem), label).toBe("Format: decimal");
      }
    }

    for (const nodeId of fractionNodes) {
      for (const level of levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          if (simplifiedPatterns.has(problem.patternId ?? "")) {
            expect(problem.formatConstraint, label).toBe("simplified-fraction");
          } else if (decimalPatterns.has(problem.patternId ?? "")) {
            expect(problem.formatConstraint, label).toBe("decimal");
          } else if (problem.patternId === "equivalent-numerator") {
            expect(problem.formatConstraint, label).toBe("evaluated-integer");
          } else {
            expect(problem.patternId, label).toBe("covered-fraction-pattern");
          }
        }
      }
    }
  }, 20_000);

  it("requires an evaluated integer on slope, linear systems, line reading, and inverse evaluation", () => {
    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expectedExpression: string,
      label: string,
      twinSeed: number,
    ) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      const cue = describeExpectedFormat(problem);
      expect(cue, label).toBe("Format: evaluated number");
      expect(cue, label).not.toMatch(/\d/);
      const slips = problem.mistakePatterns ?? [];
      expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
      expect(slips[0]?.answer, label).toBe(expectedExpression);
      expect(slips[0]?.diagnosis ?? "", label).toMatch(/unevaluated expression/);
      expect(slips[0]?.diagnosis ?? "", label).not.toMatch(/\d/);
      expect(
        checkMathAnswer(expectedExpression, problem.answer, problem.acceptableAnswers),
        `${label} unconstrained`,
      ).toBe(true);
      for (const rejected of [expectedExpression, `${problem.answer}+0`, `${problem.answer}/1`]) {
        expect(
          checkMathAnswer(
            rejected,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          `${label} reject ${rejected}`,
        ).toBe(false);
      }
      for (const accepted of [problem.answer, ...problem.acceptableAnswers]) {
        expect(
          checkMathAnswer(
            accepted,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
          `${label} accept ${accepted}`,
        ).toBe(true);
      }
      const twin = generateFreshTwin(problem, twinSeed);
      expect(twin.patternId, label).toBe(problem.patternId);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
    }

    for (let seed = 1; seed <= 8; seed += 1) {
      const slopeWarm = generateProblem("slope-intercept", seed, 1, "slope-unit-run");
      const swPts = slopeWarm.prompt.match(/\(0, (\d+)\)\$ and \$\(1, (\d+)\)/);
      expect(swPts, slopeWarm.prompt).toBeTruthy();
      expectEvaluatedInteger(slopeWarm, `${swPts?.[2]}-${swPts?.[1]}`, `slope-unit-run ${seed}`, 14000 + seed);

      const slopeCore = generateProblem("slope-intercept", seed, 2, "slope-two-points");
      const scPts = slopeCore.prompt.match(/\((\d+), (\d+)\)\$ and \$\((\d+), (\d+)\)/);
      expect(scPts, slopeCore.prompt).toBeTruthy();
      const rise = Number(scPts?.[4]) - Number(scPts?.[2]);
      const run = Number(scPts?.[3]) - Number(scPts?.[1]);
      expectEvaluatedInteger(slopeCore, `${rise}/${run}`, `slope-two-points ${seed}`, 14100 + seed);

      const slopeHard = generateProblem("slope-intercept", seed, 3, "slope-intercept-negative");
      expect(slopeHard.formatConstraint, `slope-intercept-negative ${seed}`).toBeUndefined();

      const sysWarm = generateProblem("linear-systems", seed, 1, "system-given-y");
      const syPts = sysWarm.prompt.match(/y = (\d+)\$ and \$x \+ y = (\d+)/);
      expect(syPts, sysWarm.prompt).toBeTruthy();
      expectEvaluatedInteger(sysWarm, `${syPts?.[2]}-${syPts?.[1]}`, `system-given-y ${seed}`, 14200 + seed);

      const sysCore = generateProblem("linear-systems", seed, 2, "system-add");
      const saPts = sysCore.prompt.match(/x \+ y = (-?\d+)\$ and \$x - y = (-?\d+)/);
      expect(saPts, sysCore.prompt).toBeTruthy();
      expectEvaluatedInteger(
        sysCore,
        `(${saPts?.[1]}+(${saPts?.[2]}))/2`,
        `system-add ${seed}`,
        14300 + seed,
      );

      const sysHard = generateProblem("linear-systems", seed, 3, "system-elimination-pair");
      expect(sysHard.formatConstraint, `system-elimination-pair ${seed}`).toBeUndefined();

      const graphCoreY = generateProblem("graphing-lines", seed, 2, "graph-read-y");
      const gcPts = graphCoreY.prompt.match(/\(0, (\d+)\)\$ and \$\(2, (\d+)\)/);
      expect(gcPts, graphCoreY.prompt).toBeTruthy();
      const gb = Number(gcPts?.[1]);
      const gm = (Number(gcPts?.[2]) - gb) / 2;
      expectEvaluatedInteger(graphCoreY, `${gb}+${gm}`, `graph-read-y core ${seed}`, 14400 + seed);

      const graphHardY = generateProblem("graphing-lines", seed, 3, "graph-read-y");
      const ghPts = graphHardY.prompt.match(/\(0, (\d+)\)\$ and \$\(2, (\d+)\)/);
      expect(ghPts, graphHardY.prompt).toBeTruthy();
      const hb = Number(ghPts?.[1]);
      const hm = (Number(ghPts?.[2]) - hb) / 2;
      expectEvaluatedInteger(graphHardY, `${hb}+3*(${hm})`, `graph-read-y mastery ${seed}`, 14500 + seed);

      expect(generateProblem("graphing-lines", seed, 1, "graph-equation").formatConstraint).toBeUndefined();
      expect(generateProblem("graphing-lines", seed, 2, "graph-equation").formatConstraint).toBeUndefined();

      const invCore = generateProblem("function-composition-inverses", seed, 2, "inverse-evaluate");
      const invPts = invCore.prompt.match(/f\(x\) = (\d+)x \+ (\d+)\$.*f\^\{-1\}\((\d+)\)/);
      expect(invPts, invCore.prompt).toBeTruthy();
      expectEvaluatedInteger(
        invCore,
        `(${invPts?.[3]}-${invPts?.[2]})/${invPts?.[1]}`,
        `inverse-evaluate ${seed}`,
        14600 + seed,
      );

      expect(generateProblem("function-composition-inverses", seed, 1, "compose-shifts").formatConstraint).toBeUndefined();
      expect(generateProblem("function-composition-inverses", seed, 2, "compose-linear").formatConstraint).toBeUndefined();
      expect(generateProblem("function-composition-inverses", seed, 3, "compose-twice").formatConstraint).toBeUndefined();
    }
  }, 20_000);

  it("requires an evaluated integer on radicals, vectors, determinants, and eigenvalues", () => {
    const specs = [
      { nodeId: "rational-radical-expressions", level: 1 as const, patternId: "radical-perfect-square" },
      { nodeId: "vectors-polar-intro", level: 2 as const, patternId: "vector-dot" },
      { nodeId: "vectors-polar-intro", level: 2 as const, patternId: "vector-length" },
      { nodeId: "vectors-polar-intro", level: 3 as const, patternId: "vector-sum-length" },
      { nodeId: "determinants-inverses", level: 1 as const, patternId: "determinant-diagonal" },
      { nodeId: "determinants-inverses", level: 2 as const, patternId: "determinant-2x2" },
      { nodeId: "determinants-inverses", level: 2 as const, patternId: "inverse-entry" },
      { nodeId: "determinants-inverses", level: 3 as const, patternId: "determinant-squared" },
      { nodeId: "eigenvalues-transformations", level: 1 as const, patternId: "scalar-eigenvalue" },
      { nodeId: "eigenvalues-transformations", level: 2 as const, patternId: "triangular-eigenvalue" },
      { nodeId: "eigenvalues-transformations", level: 2 as const, patternId: "eigenvalue-trace" },
      { nodeId: "eigenvalues-transformations", level: 3 as const, patternId: "eigenvalue-product" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.nodeId}:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers),
          `${label} unconstrained`,
        ).toBe(true);
        for (const rejected of [first?.answer ?? "", `${problem.answer}+0`, `${problem.answer}/1`]) {
          expect(
            checkMathAnswer(rejected, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
            `${label} reject ${rejected}`,
          ).toBe(false);
        }
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          `${label} accept`,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 15000 + seed * 19 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      expect(generateProblem("vectors-polar-intro", seed, 1, "vector-scale").formatConstraint).toBeUndefined();
      expect(generateProblem("vectors-polar-intro", seed, 2, "vector-add").formatConstraint).toBeUndefined();
      expect(generateProblem("eigenvalues-transformations", seed, 2, "diagonal-transform").formatConstraint).toBeUndefined();
    }
  }, 20_000);

  it("generates domain-range-asymptotes across all 3 difficulty levels with evaluated-integer grading and graph presets", () => {
    const specs = [
      { level: 1 as const, patternId: "vertical-asymptote-linear", hasPreset: true },
      { level: 2 as const, patternId: "horizontal-asymptote-ratio", hasPreset: true },
      { level: 2 as const, patternId: "radical-domain-bound", hasPreset: false },
      { level: 3 as const, patternId: "rational-vertical-asymptote-factored", hasPreset: true },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("domain-range-asymptotes", seed, spec.level, spec.patternId);
        const label = `domain-range-asymptotes:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        if (spec.hasPreset) expect(problem.graphPreset?.f, label).toMatch(/x/);
        else expect(problem.graphPreset, label).toBeUndefined();
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 16000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("generates product-quotient-rules across all 3 difficulty levels with evaluated-integer grading", () => {
    const specs = [
      { level: 1 as const, patternId: "product-rule-linear-quad" },
      { level: 2 as const, patternId: "product-rule-table-point" },
      { level: 2 as const, patternId: "quotient-rule-table-point" },
      { level: 3 as const, patternId: "quotient-rule-rational-point" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("product-quotient-rules", seed, spec.level, spec.patternId);
        const label = `product-quotient-rules:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 17000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("generates implicit-logarithmic-diff across all 3 difficulty levels with evaluated-integer grading", () => {
    const specs = [
      { level: 1 as const, patternId: "implicit-circle-slope" },
      { level: 2 as const, patternId: "implicit-ellipse-slope" },
      { level: 2 as const, patternId: "implicit-product-xy" },
      { level: 3 as const, patternId: "log-diff-power-point" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("implicit-logarithmic-diff", seed, spec.level, spec.patternId);
        const label = `implicit-logarithmic-diff:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 18000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("generates lhopital-indeterminate-limits across all 3 levels including the false-L'Hopital trap", () => {
    const specs = [
      { level: 1 as const, patternId: "lhopital-exp-zero" },
      { level: 2 as const, patternId: "lhopital-infinity-quad" },
      { level: 2 as const, patternId: "lhopital-false-trigger" },
      { level: 3 as const, patternId: "lhopital-twice-exp-quad" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("lhopital-indeterminate-limits", seed, spec.level, spec.patternId);
        const label = `lhopital:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 19000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("generates u-substitution-integrals across all 3 levels with evaluated-integer grading and transformed bounds", () => {
    const specs = [
      { level: 1 as const, patternId: "usub-linear-shifted-square" },
      { level: 2 as const, patternId: "usub-linear-scale-du" },
      { level: 2 as const, patternId: "usub-quad-power" },
      { level: 3 as const, patternId: "usub-shifted-bounds-root" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("u-substitution-integrals", seed, spec.level, spec.patternId);
        const label = `u-sub:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 20000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("generates related-rates-optimization across all 3 levels with evaluated-integer grading", () => {
    const specs = [
      { level: 1 as const, patternId: "related-rates-expanding-circle" },
      { level: 2 as const, patternId: "related-rates-sliding-ladder" },
      { level: 2 as const, patternId: "optimization-fenced-area" },
      { level: 3 as const, patternId: "related-rates-cone-volume" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const problem = generateProblem("related-rates-optimization", seed, spec.level, spec.patternId);
        const label = `related-rates:${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const first = problem.mistakePatterns?.[0];
        expect(first?.id, label).toBe("expression-left-unevaluated");
        expect(checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers), label).toBe(true);
        expect(
          checkMathAnswer(first?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(
          checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(true);
        const twin = generateFreshTwin(problem, 21000 + seed * 17 + spec.level);
        expect(twin.patternId, label).toBe(spec.patternId);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
      }
    }
  }, 20_000);

  it("stamps a requested difficulty onto a batch", () => {
    const batch = generateProblemBatch("order-of-ops", 4, 42, 1);
    expect(batch).toHaveLength(4);
    expect(new Set(batch.map((problem) => problem.prompt)).size).toBe(4);
    for (const problem of batch) {
      expect(problem.difficulty).toBe(1);
      expect(problem.id).toContain("-d1-");
      expect(problem.prompt).not.toContain("(");
    }
  });
});
