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
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem = generateProblem(nodeId, seed * 17);
        expect(problem.diagram?.kind, nodeId).toBe(kind);
        if (problem.diagram?.kind === "unit-circle") {
          const spec = problem.diagram as UnitCircleSpec;
          seenAngles.add(problem.patternId ?? "");
          expect(spec.sineLabel).not.toBe(problem.answer);
          expect(spec.cosineLabel).not.toBe(problem.answer);
          if (
            problem.patternId === "unit-circle-sine" ||
            problem.patternId === "unit-circle-cosine" ||
            problem.patternId === "degrees-to-radians"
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
      "Format: ordered pair (x, y)",
      "Format: vector ⟨a, b⟩",
      "Format: inequality",
      "Format: equation",
    ]);
    expect(KNOWLEDGE_GRAPH).toHaveLength(57);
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
    expect(KNOWLEDGE_GRAPH).toHaveLength(57);
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(node.id, s * 1013 + node.id.length * 37);
        expect(Boolean(p.patternId && p.patternId.trim()), node.id).toBe(true);
        expect(p.mistakePatterns?.length ?? 0, `${node.id} seed ${s}`).toBeGreaterThanOrEqual(1);
        for (const mistake of p.mistakePatterns ?? []) {
          expect(
            checkMathAnswer(mistake.answer, p.answer, p.acceptableAnswers),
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
  "derivatives-power-chain",
  "limits-continuity",
  "exponentials-logarithms",
  "trig-identities-equations",
  "derivative-applications",
  "definite-integrals",
  "graphing-lines",
  "graphing-systems",
] as const;

const GRAPH_PRESET_PATTERNS = new Set([
  "graph-intersection",
  "definite-power",
  "definite-power-bounds",
  "power-rule",
  "exp-solve",
  "exp-solve-shift",
  "quadratic-discriminant",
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
    case "similar":
      return [diagram.leftBase, diagram.leftHeight, diagram.rightBase, diagram.rightHeight];
    case "prism":
      return [diagram.length, diagram.width, diagram.height];
    default:
      return [];
  }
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
  expect(labels, problem.prompt).not.toContain(problem.answer);
  for (const accepted of problem.acceptableAnswers ?? []) {
    expect(labels, `${problem.prompt} :: ${accepted}`).not.toContain(accepted);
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

function withoutRamp<T extends { id: string; difficulty?: DifficultyLevel }>(problem: T) {
  const copy = { ...problem };
  delete copy.id;
  delete copy.difficulty;
  return copy;
}

describe("mastery difficulty ramps", () => {
  it("keeps an omitted difficulty on the legacy id and body", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(57);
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
    expect(KNOWLEDGE_GRAPH).toHaveLength(57);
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
          expectCleanMath(problem.prompt);
          expectCleanMath(problem.hint);
          for (const step of problem.steps) expectCleanMath(step);
          for (const mistake of problem.mistakePatterns ?? []) {
            expect(
              checkMathAnswer(mistake.answer, problem.answer, problem.acceptableAnswers),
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
              expect(
                checkMathAnswer(mistake.answer, problem.answer, problem.acceptableAnswers),
                `${nodeId} ${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
              ).toBe(false);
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
          expect(warm.steps).toHaveLength(2);
          expect(warm.diagram).toBeUndefined();
          expect(warm.mistakePatterns?.some((item) => item.id === "read-face-value")).toBe(true);
          expect([5, 6]).toContain(hardPlace.num.length);
          expect(new Set(hardPlace.num).size).toBe(hardPlace.num.length);
          expect([4, 5]).toContain(hardPlace.place);
          if (hardPlace.num.length === 5) expect(hardPlace.place).toBe(4);
          if (hardPlace.place === 5) expect(hardPlace.num.length).toBe(6);
          expect(hard.answer).toBe(String(Number(hardPlace.digit) * 10 ** hardPlace.place));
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
          expect(warm.mistakePatterns?.some((item) => item.id === "lcm-instead-of-gcf")).toBe(true);
          const lcmMatch = hard.prompt.match(/\\text\{LCM\}\((\d+), (\d+), (\d+)\)/);
          expect(lcmMatch, hard.prompt).toBeTruthy();
          const first = Number(lcmMatch?.[1]);
          const second = Number(lcmMatch?.[2]);
          const third = Number(lcmMatch?.[3]);
          expect(hard.answer).toBe(String(lcmPair(lcmPair(first, second), third)));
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
          expect(warm.mistakePatterns?.some((item) => item.id === "moved-left")).toBe(true);
          const movedLeft = hard.prompt.match(
            /Start at \$(\d+)\$ on a number line and move \$(\d+)\$ units to the left/,
          );
          expect(movedLeft, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(String(Number(movedLeft?.[1]) - Number(movedLeft?.[2])));
          expect(Number(hard.answer)).toBeLessThan(0);
          expect(hard.diagram?.kind).toBe("number-line");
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
          expect(warm.diagram?.kind).toBe("number-line");
          expect(warm.mistakePatterns?.some((item) => item.id === "dropped-decimal-point")).toBe(true);
          const product = hard.prompt.match(/\$0\.(\d) \\times 0\.(\d)(\d)\$/);
          expect(product, hard.prompt).toBeTruthy();
          const hundredths = Number(product?.[2]) * 10 + Number(product?.[3]);
          expect(hundredths % 10).not.toBe(0);
          expect(hard.answer).toBe(milliString(Number(product?.[1]) * hundredths));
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
          expect(warm.mistakePatterns?.some((item) => item.id === "added-the-scale-gap")).toBe(true);
          const unknown = hard.prompt.match(
            /\$\\frac\{(\d+)\}\{x\} = \\frac\{(\d+)\}\{(\d+)\}\$/,
          );
          expect(unknown, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(
            String((Number(unknown?.[1]) * Number(unknown?.[3])) / Number(unknown?.[2])),
          );
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "forgot-to-divide")).toBe(true);
        }
        if (nodeId === "percent-basics") {
          const friendly = warm.prompt.match(/What is \$(\d+)\\%\$ of \$(\d+)\$\?/);
          expect(friendly, warm.prompt).toBeTruthy();
          expect(["10", "50"]).toContain(friendly?.[1]);
          expect(warm.answer).toBe(String((Number(friendly?.[1]) * Number(friendly?.[2])) / 100));
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "percent-as-multiplier")).toBe(true);
          const missingWhole = hard.prompt.match(/\$(\d+)\$ is \$(\d+)\\%\$ of what number\?/);
          expect(missingWhole, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(
            String((Number(missingWhole?.[1]) * 100) / Number(missingWhole?.[2])),
          );
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "copied-the-part")).toBe(true);
        }
        if (nodeId === "percent-change") {
          const sale = warm.prompt.match(/A \$\\\$(\d+)\$ item is \$10\\%\$ off/);
          expect(sale, warm.prompt).toBeTruthy();
          expect(warm.prompt).toContain("sale price");
          expect(warm.answer).toBe(String(Number(sale?.[1]) - Number(sale?.[1]) / 10));
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "reported-discount-amount")).toBe(true);
          const raised = hard.prompt.match(/A \$\\\$(\d+)\$ item increases by \$(\d+)\\%\$/);
          expect(raised, hard.prompt).toBeTruthy();
          expect(hard.prompt).toContain("new price");
          const price = Number(raised?.[1]);
          const pct = Number(raised?.[2]);
          expect(hard.answer).toBe(String(price + (price * pct) / 100));
          expect(hard.diagram?.kind).toBe("tape-diagram");
          expect(hard.mistakePatterns?.some((item) => item.id === "reported-increase-amount")).toBe(true);
        }
        if (nodeId === "word-problem-modeling") {
          const drive = warm.prompt.match(/\$(\d+)\$ miles per hour[\s\S]*\$(\d+)\$ hours/);
          expect(drive, warm.prompt).toBeTruthy();
          expect(warm.answer).toBe(String(Number(drive?.[1]) * Number(drive?.[2])));
          expect(warm.diagram?.kind).toBe("tape-diagram");
          expect(warm.mistakePatterns?.some((item) => item.id === "added-rate-and-time")).toBe(true);
          const taxi = hard.prompt.match(/flat \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per mile/);
          expect(taxi, hard.prompt).toBeTruthy();
          expect(hard.answer).toBe(`${taxi?.[2]}x + ${taxi?.[1]}`);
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
            expect(
              checkMathAnswer(mistake.answer, hard.answer, hard.acceptableAnswers),
              `${mistake.answer} ~ ${hard.answer}`,
            ).toBe(false);
          }
          if (hard.diagram?.kind === "rectangle") {
            expect(hard.diagram.wLabel).toBe("?");
            expect(hard.diagram.hLabel).toBe("?");
          }
        }
        if (nodeId === "polynomial-operations") {
          expect(warm.prompt.startsWith("Add")).toBe(true);
          expect(warm.prompt).not.toContain("x^2");
          expect(hard.prompt.startsWith("Expand")).toBe(true);
          expect(hard.prompt).toContain("2x");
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
          expect(hard.patternId).toBe("chain-rule-point");
          expect(hard.prompt).toContain("f'");
          expect(hard.prompt).toContain("^3");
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
            ["0", String(a * a)].sort(),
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
          expect(hard.patternId).toBe("definite-power-bounds");
          const integral = hard.prompt.match(/\\int_\{1\}\^\{(\d+)\} (\d+)x(?:\^\{(\d+)\})?\\,dx/);
          expect(integral, hard.prompt).toBeTruthy();
          const upperBound = Number(integral?.[1]);
          const coeff = Number(integral?.[2]);
          const power = integral?.[3] ? Number(integral[3]) : 1;
          expect(coeff).toBe(power + 1);
          const upper = upperBound ** (power + 1);
          expect(hard.answer).toBe(String(upper - 1));
          expect(hard.mistakePatterns?.map((item) => item.answer)).toEqual([String(upper)]);
        }
        if (nodeId === "graphing-lines") {
          expect(warm.patternId).toBe("graph-equation");
          expect(warm.answer).toMatch(/^[1-9]\d*x \+ [1-9]\d*$/);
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
      }
    }
    expect([...factoringModes].sort()).toEqual(["difference", "gcf", "non-monic"]);
  });

  it("emits a non-spoiling graph preset only for allowlisted patterns", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(57);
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
          if (problem.patternId === "power-rule" || problem.patternId === "quadratic-discriminant") {
            expect(preset?.f, label).toMatch(/x/);
            expect(preset?.f, label).not.toBe(problem.answer);
          }
        }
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
