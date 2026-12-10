import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import { describeExpectedFormat } from "./answerFormat";
import { checkMathAnswer } from "./answerCheck";
import { generateProblem } from "./generators";
import { generatePinned } from "./lessonTransfer";
import { diagnoseMistake, generateFreshTwin } from "./mentor";
import type { GeneratedProblem, MistakePattern } from "./types";

const MENTOR_NODES = [
  "fraction-mul-div",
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
  "factoring-quadratics",
  "graphing-lines",
  "graphing-systems",
  "distance-midpoint",
  "parallel-transversals",
  "similar-triangles",
  "surface-area-volume",
  "right-triangle-trig",
] as const;

function unfactoredFromPrompt(prompt: string): string {
  const match = prompt.match(/^Factor \$(.+)\$\.$/);
  if (!match?.[1]) throw new Error(`Unparsed factor prompt: ${prompt}`);
  return match[1];
}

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
    const html = katex.renderToString(part.latex, { throwOnError: false });
    expect(html, `${text} :: ${part.latex}`).not.toContain("katex-error");
  }
}

/** Drop dollar signs and spaces beside operators so `x < 3` and `x<3` compare as one expression. */
function normalizeMentorText(text: string): string {
  return text
    .replace(/\$/g, "")
    .replace(/\s*([=+\-*/<>≤≥])\s*/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function mentorTextReveals(diagnosis: string, canonical: string): boolean {
  const needle = normalizeMentorText(canonical);
  if (!needle) return false;
  const haystack = normalizeMentorText(diagnosis);
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![0-9a-z])${escaped}(?![0-9a-z])`, "i").test(haystack);
}

function findMistake(nodeId: string, mistakeId: string): {
  problem: GeneratedProblem;
  mistake: MistakePattern;
} {
  for (let seed = 1; seed <= 400; seed++) {
    const problem = generateProblem(nodeId, seed);
    const mistake = problem.mistakePatterns?.find((item) => item.id === mistakeId);
    if (mistake) return { problem, mistake };
  }
  throw new Error(`No "${mistakeId}" pattern on ${nodeId} within 400 seeds`);
}

describe("mentor mistake diagnosis", () => {
  it("explains an inverted fraction division", () => {
    const { problem, mistake } = findMistake("fraction-mul-div", "inverted-fraction-division");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("inverted-fraction-division");
    expect(diagnosis?.diagnosis).toMatch(/first fraction/i);
    expect(diagnosis?.diagnosis).toMatch(/reciprocal/i);
    expect(
      checkMathAnswer(mistake.answer, problem.answer, problem.acceptableAnswers),
    ).toBe(false);
  });

  it("explains a missed distribution to the second term", () => {
    const { problem, mistake } = findMistake(
      "like-terms-distributive",
      "forgot-distribute-second-term",
    );
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("forgot-distribute-second-term");
    expect(diagnosis?.diagnosis).toMatch(/every term/i);
    expect(diagnosis?.diagnosis).toMatch(/left alone/i);
  });

  it("explains a sign that did not flip when it crossed the equals sign", () => {
    const { problem, mistake } = findMistake("two-step-equations", "sign-flip-across-equals");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("sign-flip-across-equals");
    expect(diagnosis?.diagnosis).toMatch(/equals sign/i);
    expect(diagnosis?.diagnosis).toMatch(/flip/i);
    expect(diagnoseMistake(problem, `x = ${mistake.answer}`)?.patternId).toBe(
      "sign-flip-across-equals",
    );
  });

  it("explains rise and run swapped on a slope", () => {
    const { problem, mistake } = findMistake("slope-intercept", "swapped-rise-run");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("swapped-rise-run");
    expect(diagnosis?.diagnosis).toMatch(/rise/i);
    expect(diagnosis?.diagnosis).toMatch(/run/i);

    let decimalCase: GeneratedProblem | null = null;
    for (let seed = 1; seed <= 80 && !decimalCase; seed++) {
      const candidate = generateProblem("slope-intercept", seed);
      if (candidate.mistakePatterns?.some((item) => item.answer === "1/2")) {
        decimalCase = candidate;
      }
    }
    expect(decimalCase).not.toBeNull();
    expect(diagnoseMistake(decimalCase!, "0.5")?.patternId).toBe("swapped-rise-run");
  });

  it("names an unfactored polynomial on every factoring difficulty", () => {
    const levels = [1, 2, 3, undefined] as const;
    for (const level of levels) {
      for (let seed = 1; seed <= 24; seed += 1) {
        const problem = generateProblem("factoring-quadratics", seed, level);
        const label = `d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
        const unfactored = unfactoredFromPrompt(problem.prompt);
        const reordered = reorderedUnfactored(unfactored);
        expect(problem.formatConstraint, label).toBe("factored-product");
        expect(describeExpectedFormat(problem), label).toBe("Format: factored product");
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
        if (unfactored === "x^2 + 5x + 6") expect(reordered).toBe("5x + x^2 + 6");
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
      }
    }
  });

  it("names an unfactored difference of squares on polynomial-operations", () => {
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

    let omittedHits = 0;
    for (let seed = 1; seed <= 48; seed += 1) {
      const problem = generateProblem("polynomial-operations", seed);
      if (problem.patternId !== "poly-difference-of-squares") continue;
      omittedHits += 1;
      expectFactoredDifference(problem, `omitted seed ${seed}`, 9000 + seed);
    }
    expect(omittedHits).toBeGreaterThan(0);
  });

  it("names an unexpanded product on polynomial expand problems", () => {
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
    for (let seed = 1; seed <= 24; seed += 1) {
      const warm = generateProblem("polynomial-operations", seed, 1);
      expect(warm.patternId, `d1 seed ${seed}`).toBe("poly-add");
      expect(warm.formatConstraint, `d1 seed ${seed}`).toBeUndefined();
    }
  });

  it("explains a sign error while factoring", () => {
    const { problem, mistake } = findMistake("factoring-quadratics", "factor-sign-flip");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("factor-sign-flip");
    expect(diagnosis?.diagnosis).toMatch(/sign/i);
    expect(
      checkMathAnswer("(x + 3)(x + 2)", "(x+2)(x+3)"),
    ).toBe(true);
  });

  it("explains a swapped trig ratio", () => {
    const { problem, mistake } = findMistake("right-triangle-trig", "trig-swapped-ratio");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("trig-swapped-ratio");
    expect(diagnosis?.diagnosis).toMatch(/opposite|adjacent|hypotenuse|upside/i);
  });

  it("explains using the diameter in place of the radius", () => {
    const { problem, mistake } = findMistake("circles", "diameter-instead-of-radius");
    const diagnosis = diagnoseMistake(problem, mistake.answer);
    expect(diagnosis?.patternId).toBe("diameter-instead-of-radius");
    expect(diagnosis?.diagnosis).toMatch(/diameter/i);
    expect(diagnosis?.diagnosis).toMatch(/radius/i);
  });

  it("names a collapsed expanded form instead of treating it as correct", () => {
    const sample = {
      answer: "5000 + 80 + 2",
      acceptableAnswers: ["5000 + 80 + 2"],
      formatConstraint: "place-sum" as const,
      mistakePatterns: [
        {
          id: "collapsed-expanded-form",
          answer: "5082",
          diagnosis:
            "The digits were collapsed into the whole number instead of a sum of place values.",
        },
      ],
    };
    expect(diagnoseMistake(sample, "5082")?.patternId).toBe("collapsed-expanded-form");
    expect(diagnoseMistake(sample, "80 + 5000 + 2")).toBeNull();

    const problem = generatePinned("place-value", 11, 2, "place-value-expanded");
    const collapsed = problem.mistakePatterns?.find((item) => item.id === "collapsed-expanded-form");
    expect(collapsed?.answer).toMatch(/^\d+$/);
    expect(collapsed?.diagnosis.length ?? 0).toBeGreaterThan(40);
    expect(collapsed?.diagnosis ?? "").not.toMatch(/\d/);
    expect(collapsed?.diagnosis ?? "").not.toContain(problem.answer);
    expect(collapsed?.diagnosis ?? "").not.toContain(collapsed?.answer ?? "");
    expect(mentorTextReveals(collapsed?.diagnosis ?? "", problem.answer)).toBe(false);
    expect(mentorTextReveals(collapsed?.diagnosis ?? "", collapsed?.answer ?? "")).toBe(false);
    expect(diagnoseMistake(problem, collapsed?.answer ?? "")?.patternId).toBe("collapsed-expanded-form");
    expect(diagnoseMistake(problem, problem.answer)).toBeNull();
  });

  it("names each canceled difference-quotient slip on its own id", () => {
    const families = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      const problem = generateProblem("derivatives-power-chain", seed, 2, "difference-quotient");
      expect(problem.patternId).toBe("difference-quotient");
      expect(problem.formatConstraint).toBe("canceled-quotient");
      families.add(problem.prompt.includes("x^2") ? "quadratic" : "linear");
      const slips = problem.mistakePatterns ?? [];
      expect(slips.length).toBe(3);
      for (const mistake of slips) {
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            "canceled-quotient",
          ),
          `${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId).toBe(mistake.id);
        expect(diagnoseMistake(problem, mistake.answer)?.diagnosis).toBe(mistake.diagnosis);
        expect(mistake.diagnosis.length).toBeGreaterThan(40);
        expectCleanMath(mistake.diagnosis);
      }
      for (let left = 0; left < slips.length; left += 1) {
        for (let right = left + 1; right < slips.length; right += 1) {
          expect(checkMathAnswer(slips[left]!.answer, slips[right]!.answer)).toBe(false);
        }
      }
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expectCleanMath(problem.prompt);
    }
    expect([...families].sort()).toEqual(["linear", "quadratic"]);
  });

  it("names each canceled-limit slip on its own id", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 24; seed += 1) {
      const problem = generateProblem("limits-continuity", seed, 1, "canceled-limit");
      expect(problem.patternId).toBe("canceled-limit");
      expect(problem.formatConstraint).toBe("canceled-quotient");
      seen.add(problem.prompt);
      const slips = problem.mistakePatterns ?? [];
      expect(slips.map((item) => item.id)).toEqual([
        "limit-plugged-hole",
        "limit-stopped-at-factor",
        "limit-reported-the-input",
      ]);
      for (const mistake of slips) {
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            "canceled-quotient",
          ),
          `${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId).toBe(mistake.id);
        expect(diagnoseMistake(problem, mistake.answer)?.diagnosis).toBe(mistake.diagnosis);
        expect(mistake.diagnosis.length).toBeGreaterThan(40);
        expectCleanMath(mistake.diagnosis);
      }
      for (let left = 0; left < slips.length; left += 1) {
        for (let right = left + 1; right < slips.length; right += 1) {
          expect(checkMathAnswer(slips[left]!.answer, slips[right]!.answer)).toBe(false);
          expect(checkMathAnswer(slips[left]!.answer, problem.answer, problem.acceptableAnswers)).toBe(
            false,
          );
        }
      }
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expectCleanMath(problem.prompt);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("names each ftc-both-bounds slip on its own id", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 16; seed += 1) {
      const problem = generateProblem("definite-integrals", seed, 2, "ftc-both-bounds");
      expect(problem.patternId).toBe("ftc-both-bounds");
      expect(problem.formatConstraint).toBe("evaluated-integer");
      seen.add(problem.prompt);
      const slips = problem.mistakePatterns ?? [];
      expect(slips.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        "integral-upper-only",
        "integral-reversed-bounds",
        "integral-evaluated-integrand",
      ]);
      const unevaluated = slips[0]!;
      expect(
        checkMathAnswer(unevaluated.answer, problem.answer, problem.acceptableAnswers),
        `${unevaluated.answer} ~ ${problem.answer}`,
      ).toBe(true);
      expect(
        checkMathAnswer(
          unevaluated.answer,
          problem.answer,
          problem.acceptableAnswers,
          "evaluated-integer",
        ),
        `${unevaluated.answer} ~ ${problem.answer}`,
      ).toBe(false);
      const integerSlips = slips.slice(1);
      for (const integer of integerSlips) {
        expect(checkMathAnswer(unevaluated.answer, integer.answer)).toBe(false);
      }
      for (const mistake of slips) {
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            "evaluated-integer",
          ),
          `${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId).toBe(mistake.id);
        expect(diagnoseMistake(problem, mistake.answer)?.diagnosis).toBe(mistake.diagnosis);
        expect(mistake.diagnosis.length).toBeGreaterThan(40);
        expectCleanMath(mistake.diagnosis);
      }
      for (let left = 0; left < integerSlips.length; left += 1) {
        for (let right = left + 1; right < integerSlips.length; right += 1) {
          expect(checkMathAnswer(integerSlips[left]!.answer, integerSlips[right]!.answer)).toBe(false);
          expect(
            checkMathAnswer(integerSlips[left]!.answer, problem.answer, problem.acceptableAnswers),
          ).toBe(false);
        }
      }
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expectCleanMath(problem.prompt);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("requires an evaluated integer on integer-valued calculus patterns and keeps the operation slips", () => {
    function leadingZero(ans: string): string {
      return ans.startsWith("-") ? `-0${ans.slice(1)}` : `0${ans}`;
    }

    function keptSiblings(
      problem: GeneratedProblem,
      unevaluated: string,
      candidates: { id: string; answer: string }[],
    ): { id: string; answer: string }[] {
      const kept: { id: string; answer: string }[] = [];
      for (const slip of candidates) {
        if (
          checkMathAnswer(
            slip.answer,
            problem.answer,
            problem.acceptableAnswers,
            "evaluated-integer",
          )
        ) {
          continue;
        }
        if (checkMathAnswer(slip.answer, unevaluated)) continue;
        if (kept.some((earlier) => checkMathAnswer(slip.answer, earlier.answer))) continue;
        kept.push(slip);
      }
      return kept;
    }

    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(expressions.length).toBeGreaterThan(0);
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      for (const accepted of [ans, `(${ans})`, `x=${ans}`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, leadingZero(ans), `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        const noted = diagnoseMistake(problem, slip.answer);
        expect(noted?.patternId, slip.id).toBe(slip.id);
        expect(noted?.diagnosis.length ?? 0, slip.id).toBeGreaterThan(40);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      const twin = generateFreshTwin(problem, 19100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const product = generateProblem("derivatives-power-chain", seed, 3, "product-rule-point");
      expect(product.patternId).toBe("product-rule-point");
      expect(product.difficulty).toBe(3);
      const productParts = product.prompt.match(
        /If \$f\(x\) = \(x\+(\d+)\)\(x\+(\d+)\)\$, what is \$f'\((\d+)\)\$\?/,
      );
      expect(productParts, product.prompt).toBeTruthy();
      const left = Number(productParts?.[1]);
      const right = Number(productParts?.[2]);
      const at = Number(productParts?.[3]);
      const productRaw = `2*${at}+${left + right}`;
      expect(product.answer).toBe(String(2 * at + left + right));
      expectEvaluatedInteger(
        product,
        [productRaw, `${2 * at}+${left + right}`],
        keptSiblings(product, productRaw, [
          { id: "product-dropped-a-constant", answer: String(2 * at + left) },
          { id: "product-evaluated-original", answer: String((at + left) * (at + right)) },
        ]),
      );

      const chain = generateProblem("derivatives-power-chain", seed, 2, "chain-rule-point");
      expect(chain.patternId).toBe("chain-rule-point");
      expect(chain.difficulty).toBe(2);
      const chainParts = chain.prompt.match(
        /If \$f\(x\) = \(x\^2 \+ (\d+)\)\^2\$, what is \$f'\((\d+)\)\$\?/,
      );
      expect(chainParts, chain.prompt).toBeTruthy();
      const chainK = Number(chainParts?.[1]);
      const chainAt = Number(chainParts?.[2]);
      const chainInside = chainAt * chainAt + chainK;
      const chainRaw = `4*${chainAt}*${chainInside}`;
      expect(chain.answer).toBe(String(4 * chainAt * chainInside));
      expectEvaluatedInteger(
        chain,
        [chainRaw, `${4 * chainAt}*${chainInside}`],
        keptSiblings(chain, chainRaw, [
          { id: "chain-forgot-inner", answer: String(2 * chainInside) },
        ]),
      );

      const cubed = generateProblem("derivatives-power-chain", seed, 3, "chain-rule-point");
      expect(cubed.patternId).toBe("chain-rule-point");
      expect(cubed.difficulty).toBe(3);
      const cubedParts = cubed.prompt.match(
        /If \$f\(x\) = \(x\^2 \+ (\d+)\)\^3\$, what is \$f'\((\d+)\)\$\?/,
      );
      expect(cubedParts, cubed.prompt).toBeTruthy();
      const cubedK = Number(cubedParts?.[1]);
      const cubedAt = Number(cubedParts?.[2]);
      const cubedInside = cubedAt * cubedAt + cubedK;
      const cubedRaw = `6*${cubedAt}*${cubedInside}^2`;
      expect(cubed.answer).toBe(String(6 * cubedAt * cubedInside * cubedInside));
      expectEvaluatedInteger(
        cubed,
        [cubedRaw, `6*${cubedAt}*${cubedInside * cubedInside}`],
        keptSiblings(cubed, cubedRaw, [
          { id: "chain-forgot-inner", answer: String(3 * cubedInside * cubedInside) },
          { id: "chain-forgot-outer", answer: String(2 * cubedAt * cubedInside * cubedInside) },
        ]),
      );

      const powerRule = generateProblem("derivatives-power-chain", seed, 2, "power-rule-at-point");
      expect(powerRule.patternId).toBe("power-rule-at-point");
      expect(powerRule.difficulty).toBe(2);
      const powerParts = powerRule.prompt.match(
        /If \$f\(x\) = (\d*)x\^\{(\d+)\}\$, what is \$f'\((\d+)\)\$\?/,
      );
      expect(powerParts, powerRule.prompt).toBeTruthy();
      const coeff = powerParts?.[1] ? Number(powerParts[1]) : 1;
      const power = Number(powerParts?.[2]);
      const point = Number(powerParts?.[3]);
      const derivCoeff = coeff * power;
      const powerRaw = `${derivCoeff}*${point}^${power - 1}`;
      expect(powerRule.answer).toBe(String(derivCoeff * point ** (power - 1)));
      const powerKept = keptSiblings(powerRule, powerRaw, [
        { id: "derivative-evaluated-original", answer: String(coeff * point ** power) },
        { id: "power-forgot-exponent-factor", answer: String(coeff * point ** (power - 1)) },
      ]);
      if (power === point) {
        expect(powerKept.some((item) => item.id === "derivative-evaluated-original")).toBe(false);
      }
      expectEvaluatedInteger(powerRule, [powerRaw, `${derivCoeff}*${point ** (power - 1)}`], powerKept);

      const warmIntegral = generateProblem("definite-integrals", seed, 1, "definite-power");
      expect(warmIntegral.patternId).toBe("definite-power");
      expect(warmIntegral.difficulty).toBe(1);
      const warmParts = warmIntegral.prompt.match(/Evaluate \$\\int_\{0\}\^\{(\d+)\} x\\,dx\$\./);
      expect(warmParts, warmIntegral.prompt).toBeTruthy();
      const warmBound = Number(warmParts?.[1]);
      const warmRaw = `${warmBound}^2/2`;
      expect(warmIntegral.answer).toBe(String((warmBound * warmBound) / 2));
      expectEvaluatedInteger(
        warmIntegral,
        [warmRaw, `${warmBound * warmBound}/2`],
        [{ id: "integral-forgot-divisor", answer: String(warmBound * warmBound) }],
      );

      const coreIntegral = generateProblem("definite-integrals", seed, 2, "definite-power");
      expect(coreIntegral.patternId).toBe("definite-power");
      expect(coreIntegral.difficulty).toBe(2);
      const coreParts = coreIntegral.prompt.match(
        /Evaluate \$\\int_\{0\}\^\{(\d+)\} (\d*)x(?:\^\{(\d+)\})?\\,dx\$\./,
      );
      expect(coreParts, coreIntegral.prompt).toBeTruthy();
      const coreBound = Number(coreParts?.[1]);
      const coreCoeff = coreParts?.[2] ? Number(coreParts[2]) : 1;
      const corePower = coreParts?.[3] ? Number(coreParts[3]) : 1;
      const coreRaw = `${coreCoeff === 1 ? "" : `${coreCoeff}*`}${coreBound}^${corePower + 1}/${corePower + 1}`;
      expect(coreIntegral.answer).toBe(
        String((coreCoeff * coreBound ** (corePower + 1)) / (corePower + 1)),
      );
      expectEvaluatedInteger(
        coreIntegral,
        [coreRaw, `${coreCoeff * coreBound ** (corePower + 1)}/${corePower + 1}`],
        [
          {
            id: "integral-forgot-divisor",
            answer: String(coreCoeff * coreBound ** (corePower + 1)),
          },
        ],
      );

      const bounds = generateProblem("definite-integrals", seed, 3, "definite-power-bounds");
      expect(bounds.patternId).toBe("definite-power-bounds");
      expect(bounds.difficulty).toBe(3);
      const boundParts = bounds.prompt.match(
        /Evaluate \$\\int_\{1\}\^\{(\d+)\} (\d+)x(?:\^\{(\d+)\})?\\,dx\$\./,
      );
      expect(boundParts, bounds.prompt).toBeTruthy();
      const upperBound = Number(boundParts?.[1]);
      const boundPower = boundParts?.[3] ? Number(boundParts[3]) : 1;
      const upper = upperBound ** (boundPower + 1);
      const boundsRaw = `${upperBound}^${boundPower + 1}-1`;
      expect(bounds.answer).toBe(String(upper - 1));
      expectEvaluatedInteger(
        bounds,
        [boundsRaw, `${upper}-1`],
        [{ id: "integral-upper-only", answer: String(upper) }],
      );

      const both = generateProblem("definite-integrals", seed, 2, "ftc-both-bounds");
      expect(both.patternId).toBe("ftc-both-bounds");
      expect(both.difficulty).toBe(2);
      const bothParts = both.prompt.match(
        /Evaluate \$\\int_\{(\d+)\}\^\{(\d+)\} (\d+)x(?:\^(\d+))?\\,dx\$/,
      );
      expect(bothParts, both.prompt).toBeTruthy();
      const lowerLimit = Number(bothParts?.[1]);
      const upperLimit = Number(bothParts?.[2]);
      const bothPower = bothParts?.[4] ? Number(bothParts[4]) : 1;
      const upperVal = upperLimit ** (bothPower + 1);
      const lowerVal = lowerLimit ** (bothPower + 1);
      const bothRaw = `${upperLimit}^${bothPower + 1}-${lowerLimit}^${bothPower + 1}`;
      expect(both.answer).toBe(String(upperVal - lowerVal));
      const bothKept = keptSiblings(both, bothRaw, [
        { id: "integral-upper-only", answer: String(upperVal) },
        { id: "integral-reversed-bounds", answer: String(lowerVal - upperVal) },
        { id: "integral-evaluated-integrand", answer: String((bothPower + 1) * upperLimit ** bothPower) },
      ]);
      expect(bothKept.map((item) => item.id)).toEqual([
        "integral-upper-only",
        "integral-reversed-bounds",
        "integral-evaluated-integrand",
      ]);
      expectEvaluatedInteger(both, [bothRaw, `${upperVal}-${lowerVal}`], bothKept);
    }
  });

  it("names each interval-extremum slip on its own id", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 16; seed += 1) {
      const problem = generateProblem("derivative-applications", seed, 2, "interval-extremum");
      expect(problem.patternId).toBe("interval-extremum");
      expect(problem.formatConstraint).toBe("evaluated-integer");
      seen.add(problem.prompt);
      const slips = problem.mistakePatterns ?? [];
      expect(slips.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        "reported-critical-x",
        "reported-the-other-extreme",
        "reported-left-endpoint",
      ]);
      const unevaluated = slips[0]!;
      expect(
        checkMathAnswer(unevaluated.answer, problem.answer, problem.acceptableAnswers),
        `${unevaluated.answer} ~ ${problem.answer}`,
      ).toBe(true);
      expect(
        checkMathAnswer(
          unevaluated.answer,
          problem.answer,
          problem.acceptableAnswers,
          "evaluated-integer",
        ),
        `${unevaluated.answer} ~ ${problem.answer}`,
      ).toBe(false);
      const integerSlips = slips.slice(1);
      for (const integer of integerSlips) {
        expect(checkMathAnswer(unevaluated.answer, integer.answer)).toBe(false);
      }
      for (const mistake of slips) {
        expect(
          checkMathAnswer(
            mistake.answer,
            problem.answer,
            problem.acceptableAnswers,
            "evaluated-integer",
          ),
          `${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId).toBe(mistake.id);
        expect(diagnoseMistake(problem, mistake.answer)?.diagnosis).toBe(mistake.diagnosis);
        expect(mistake.diagnosis.length).toBeGreaterThan(40);
        expectCleanMath(mistake.diagnosis);
      }
      for (let left = 0; left < integerSlips.length; left += 1) {
        for (let right = left + 1; right < integerSlips.length; right += 1) {
          expect(checkMathAnswer(integerSlips[left]!.answer, integerSlips[right]!.answer)).toBe(false);
          expect(
            checkMathAnswer(integerSlips[left]!.answer, problem.answer, problem.acceptableAnswers),
          ).toBe(false);
        }
      }
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expectCleanMath(problem.prompt);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("requires an evaluated integer on derivative-applications patterns and keeps the operation slips", () => {
    function leadingZero(ans: string): string {
      return ans.startsWith("-") ? `-0${ans.slice(1)}` : `0${ans}`;
    }

    function keptSiblings(
      problem: GeneratedProblem,
      unevaluated: string,
      candidates: { id: string; answer: string }[],
    ): { id: string; answer: string }[] {
      const kept: { id: string; answer: string }[] = [];
      for (const slip of candidates) {
        if (
          checkMathAnswer(
            slip.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          )
        ) {
          continue;
        }
        if (checkMathAnswer(slip.answer, unevaluated)) continue;
        if (kept.some((earlier) => checkMathAnswer(slip.answer, earlier.answer))) continue;
        kept.push(slip);
      }
      return kept;
    }

    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(expressions.length).toBeGreaterThan(0);
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      for (const accepted of [ans, `(${ans})`, `x=${ans}`, ...problem.acceptableAnswers]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, leadingZero(ans), `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        const noted = diagnoseMistake(problem, slip.answer);
        expect(noted?.patternId, slip.id).toBe(slip.id);
        expect(noted?.diagnosis.length ?? 0, slip.id).toBeGreaterThan(40);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      const twin = generateFreshTwin(problem, 19100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const warm = generateProblem("derivative-applications", seed, 1, "vertex-x");
      expect(warm.patternId).toBe("vertex-x");
      expect(warm.difficulty).toBe(1);
      const warmParts = warm.prompt.match(
        /Find the \$x\$-coordinate of the minimum of \$f\(x\) = x\^2 - (\d+)x\$\./,
      );
      expect(warmParts, warm.prompt).toBeTruthy();
      const warmS = Number(warmParts?.[1]);
      expect(warm.answer).toBe(String(warmS / 2));
      const warmRaw = `${warmS}/2`;
      expectEvaluatedInteger(
        warm,
        [warmRaw],
        keptSiblings(warm, warmRaw, [{ id: "vertex-used-linear-coeff", answer: String(warmS) }]),
      );

      const coreX = generateProblem("derivative-applications", seed, 2, "vertex-x");
      expect(coreX.patternId).toBe("vertex-x");
      expect(coreX.difficulty).toBe(2);
      const coreParts = coreX.prompt.match(
        /Find the \$x\$-coordinate of the minimum of \$f\(x\) = x\^2 - (\d+)x \+ (\d+)\$\./,
      );
      expect(coreParts, coreX.prompt).toBeTruthy();
      const coreS = Number(coreParts?.[1]);
      expect(coreX.answer).toBe(String(coreS / 2));
      const coreRaw = `${coreS}/2`;
      expectEvaluatedInteger(
        coreX,
        [coreRaw],
        keptSiblings(coreX, coreRaw, [{ id: "vertex-used-linear-coeff", answer: String(coreS) }]),
      );

      const mid = generateProblem("derivative-applications", seed, 2, "vertex-max-value");
      expect(mid.patternId).toBe("vertex-max-value");
      expect(mid.difficulty).toBe(2);
      const midParts = mid.prompt.match(/Find the maximum value of \$f\(x\) = -x\^2 \+ (\d+)x\$\./);
      expect(midParts, mid.prompt).toBeTruthy();
      const midS = Number(midParts?.[1]);
      expect(mid.answer).toBe(String((midS * midS) / 4));
      const midRaw = `${midS}^2/4`;
      expectEvaluatedInteger(
        mid,
        [midRaw],
        keptSiblings(mid, midRaw, [
          { id: "reported-critical-x", answer: String(midS / 2) },
          { id: "vertex-squared-without-dividing", answer: String(midS * midS) },
        ]),
      );

      const hard = generateProblem("derivative-applications", seed, 3, "vertex-max-value");
      expect(hard.patternId).toBe("vertex-max-value");
      expect(hard.difficulty).toBe(3);
      const hardParts = hard.prompt.match(
        /Find the maximum value of \$f\(x\) = -x\^2 \+ (\d+)x \+ (\d+)\$\./,
      );
      expect(hardParts, hard.prompt).toBeTruthy();
      const hardS = Number(hardParts?.[1]);
      const hardC = Number(hardParts?.[2]);
      expect(hard.answer).toBe(String((hardS * hardS) / 4 + hardC));
      const hardRaw = `${hardS}^2/4+${hardC}`;
      expectEvaluatedInteger(
        hard,
        [hardRaw],
        keptSiblings(hard, hardRaw, [
          { id: "reported-critical-x", answer: String(hardS / 2) },
          { id: "vertex-forgot-constant", answer: String((hardS * hardS) / 4) },
        ]),
      );

      const interval = generateProblem("derivative-applications", seed, 2, "interval-extremum");
      expect(interval.patternId).toBe("interval-extremum");
      expect(interval.difficulty).toBe(2);
      const parsed = interval.prompt.match(
        /Find the absolute \$\\text\{(maximum|minimum)\}\$ value of \$f\(x\) = x\^2 - (\d+)x \+ (\d+)\$ on the closed interval \$\[0, (\d+)\]\$/,
      );
      expect(parsed, interval.prompt).toBeTruthy();
      const ask = parsed?.[1];
      const s = Number(parsed?.[2]);
      const c = Number(parsed?.[3]);
      const right = Number(parsed?.[4]);
      const criticalX = s / 2;
      const criticalVal = s / 2 + 1;
      const leftVal = c;
      const rightVal = right * right - s * right + c;
      const answerNum = ask === "maximum" ? rightVal : criticalVal;
      expect(interval.answer).toBe(String(answerNum));
      const intervalRaw = ask === "maximum" ? `${right}^2-${s}*${right}+${c}` : `${s}/2+1`;
      expectEvaluatedInteger(
        interval,
        [intervalRaw],
        keptSiblings(interval, intervalRaw, [
          { id: "reported-critical-x", answer: String(criticalX) },
          { id: "reported-the-other-extreme", answer: String(ask === "maximum" ? criticalVal : rightVal) },
          { id: "reported-left-endpoint", answer: String(leftVal) },
        ]),
      );
    }
  });

  it("names an uncanceled rational quotient and accepts the simplified binomial", () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const problem = generateProblem("rational-radical-expressions", seed, 2, "rational-cancel");
      const p = Number(problem.answer.replace(/^x \+ /, ""));
      expect(problem.formatConstraint).toBe("canceled-quotient");
      const compact = `(x^2-${p * p})/(x-${p})`;
      const spaced = `(x^2 - ${p * p})/(x - ${p})`;
      const overOne = `(x+${p})/1`;
      expect(diagnoseMistake(problem, compact)?.patternId).toBe("rational-left-uncanceled");
      expect(diagnoseMistake(problem, spaced)?.patternId).toBe("rational-left-uncanceled");
      expect(diagnoseMistake(problem, overOne)?.patternId).toBe("rational-left-uncanceled");
      expect(diagnoseMistake(problem, `x+${p}`)).toBeNull();
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expectCleanMath(diagnoseMistake(problem, spaced)?.diagnosis ?? "");
    }
  });

  it("rejects an unsimplified rational product and accepts the integer", () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const problem = generateProblem("rational-radical-expressions", seed, 2, "rational-product");
      expect(problem.formatConstraint).toBe("canceled-quotient");
      const slip = problem.mistakePatterns?.find((item) => item.id === "rational-left-uncanceled");
      expect(slip).toBeTruthy();
      expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId).toBe("rational-left-uncanceled");
      expect(
        checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      ).toBe(false);
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expect(
        checkMathAnswer(problem.answer, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
      ).toBe(true);
      expectCleanMath(slip?.diagnosis ?? "");
    }
  });

  it("names an uncombined exponent and accepts the integer", () => {
    const specs = [
      { patternId: "product-of-powers", level: 1 as const },
      { patternId: "exponent-laws", level: 2 as const },
      { patternId: "power-of-a-power", level: 3 as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("integer-exponents", seed, spec.level, spec.patternId);
        expect(problem.formatConstraint).toBe("evaluated-exponent");
        expect(describeExpectedFormat(problem)).toBe("Format: evaluated exponent");
        const slip = problem.mistakePatterns?.find((item) => item.id === "exponent-left-uncombined");
        expect(slip).toBeTruthy();
        expect(slip?.diagnosis ?? "").not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "").not.toContain(problem.answer);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId).toBe("exponent-left-uncombined");
        expect(diagnoseMistake(problem, problem.answer)).toBeNull();
        expect(diagnoseMistake(problem, `x^${problem.answer}`)).toBeNull();
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers)).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        ).toBe(false);
        expectCleanMath(slip?.diagnosis ?? "");
      }
    }
  });

  it("names an unevaluated integer expression and accepts the integer", () => {
    const specs = [
      { patternId: "exp-evaluate", level: 1 as const, kept: "exp-multiplied-exponent" },
      { patternId: "exp-evaluate", level: 2 as const, kept: "exp-multiplied-exponent" },
      { patternId: "log-base-2", level: 2 as const, kept: "log-returned-argument" },
      { patternId: "exp-solve", level: 2 as const, kept: "exp-solved-as-half" },
      { patternId: "exp-solve-shift", level: 3 as const, kept: "exp-forgot-shift" },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("exponentials-logarithms", seed, spec.level, spec.patternId);
        expect(problem.patternId).toBe(spec.patternId);
        expect(problem.formatConstraint).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
        const slip = problem.mistakePatterns?.find((item) => item.id === "expression-left-unevaluated");
        expect(slip).toBeTruthy();
        expect(slip?.diagnosis ?? "").not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "").not.toContain(problem.answer);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId).toBe("expression-left-unevaluated");
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.diagnosis ?? "").not.toContain(problem.answer);
        expect(diagnoseMistake(problem, problem.answer)).toBeNull();
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers)).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        ).toBe(false);
        expectCleanMath(slip?.diagnosis ?? "");
        const kept = problem.mistakePatterns?.find((item) => item.id === spec.kept);
        expect(kept).toBeTruthy();
        expect(diagnoseMistake(problem, kept?.answer ?? "")?.patternId).toBe(spec.kept);
      }
    }

    let warmup: GeneratedProblem | null = null;
    for (let seed = 1; seed <= 80 && !warmup; seed += 1) {
      const problem = generateProblem("exponentials-logarithms", seed, 1);
      if (problem.prompt.includes("$7 \\cdot 2^{2}$")) warmup = problem;
    }
    expect(warmup).toBeTruthy();
    for (const unfinished of ["7*2^2", "7*4"]) {
      const noted = diagnoseMistake(warmup!, unfinished);
      expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
      expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
      expect(noted?.diagnosis ?? "", unfinished).not.toContain("28");
    }
    expect(diagnoseMistake(warmup!, "14")?.patternId).toBe("exp-multiplied-exponent");

    let logarithm: GeneratedProblem | null = null;
    for (let seed = 1; seed <= 400 && !logarithm; seed += 1) {
      const problem = generateProblem("exponentials-logarithms", seed, 2);
      if (problem.patternId === "log-base-2" && problem.answer === "2") logarithm = problem;
    }
    expect(logarithm).toBeTruthy();
    for (const unfinished of ["ln(e^2)", "log(4)/log(2)"]) {
      const noted = diagnoseMistake(logarithm!, unfinished);
      expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
      expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
      expect(noted?.diagnosis ?? "", unfinished).not.toContain(logarithm!.answer);
    }
    expect(diagnoseMistake(logarithm!, "4")?.patternId).toBe("log-returned-argument");

    const mastery = generateProblem("exponentials-logarithms", 1, 3);
    const shifted = mastery.prompt.match(/2\^\{x\+1\} = 2\^\{(\d+)\}/);
    expect(shifted).toBeTruthy();
    const k = shifted?.[1] ?? "";
    const noted = diagnoseMistake(mastery, `${k}-1`);
    expect(noted?.patternId).toBe("expression-left-unevaluated");
    expect(noted?.diagnosis ?? "").not.toMatch(/\d/);
    expect(noted?.diagnosis ?? "").not.toContain(mastery.answer);
    expect(diagnoseMistake(mastery, k)?.patternId).toBe("exp-forgot-shift");
  });

  it("requires an evaluated integer on order of operations and keeps the PEMDAS slips", () => {
    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      pemdas: { id: string; answer: string },
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        pemdas.id,
      ]);
      for (const accepted of [ans, `(${ans})`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      expect(diagnoseMistake(problem, pemdas.answer)?.patternId).toBe(pemdas.id);
      const twin = generateFreshTwin(problem, 8100 + expressions.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const warm = generateProblem("order-of-ops", seed, 1);
      const warmParts = warm.prompt.match(/^Evaluate \$(\d+) \+ (\d+) \\times (\d+)\$\.$/);
      expect(warm.patternId).toBe("order-ops-add-mul");
      expect(warmParts, warm.prompt).toBeTruthy();
      const warmA = Number(warmParts?.[1]);
      const warmB = Number(warmParts?.[2]);
      const warmC = Number(warmParts?.[3]);
      expectEvaluatedInteger(
        warm,
        [`${warmA}+${warmB}*${warmC}`, `${warmA}+(${warmB}*${warmC})`, `${warmA}+${warmB * warmC}`],
        { id: "added-before-multiplying", answer: String((warmA + warmB) * warmC) },
      );

      const core = generateProblem("order-of-ops", seed, 2, "order-ops-add-mul");
      const coreParts = core.prompt.match(/^Evaluate \$(\d+) \+ (\d+) \\times (\d+)\$\.$/);
      expect(core.patternId).toBe("order-ops-add-mul");
      expect(coreParts, core.prompt).toBeTruthy();
      const coreA = Number(coreParts?.[1]);
      const coreB = Number(coreParts?.[2]);
      const coreC = Number(coreParts?.[3]);
      expectEvaluatedInteger(
        core,
        [`${coreA}+${coreB}*${coreC}`, `${coreA}+(${coreB}*${coreC})`, `${coreA}+${coreB * coreC}`],
        { id: "added-before-multiplying", answer: String((coreA + coreB) * coreC) },
      );

      const grouped = generateProblem("order-of-ops", seed, 2, "order-ops-parens");
      const groupedParts = grouped.prompt.match(
        /^Evaluate \$\((\d+) \+ (\d+)\) \\times (\d+) - (\d+)\$\.$/,
      );
      expect(grouped.patternId).toBe("order-ops-parens");
      expect(groupedParts, grouped.prompt).toBeTruthy();
      const groupA = Number(groupedParts?.[1]);
      const groupB = Number(groupedParts?.[2]);
      const groupD = Number(groupedParts?.[3]);
      const groupC = Number(groupedParts?.[4]);
      expectEvaluatedInteger(
        grouped,
        [`(${groupA}+${groupB})*${groupD}-${groupC}`],
        { id: "ignored-parentheses", answer: String(groupA + groupB * groupD - groupC) },
      );

      const mastery = generateProblem("order-of-ops", seed, 3);
      const masteryParts = mastery.prompt.match(/^Evaluate \$\((\d+) \+ (\d+)\)\^2 - (\d+)\$\.$/);
      expect(mastery.patternId).toBe("order-ops-power-parens");
      expect(masteryParts, mastery.prompt).toBeTruthy();
      const mastA = Number(masteryParts?.[1]);
      const mastB = Number(masteryParts?.[2]);
      const mastC = Number(masteryParts?.[3]);
      expectEvaluatedInteger(
        mastery,
        [`(${mastA}+${mastB})^2-${mastC}`],
        { id: "ignored-parentheses", answer: String(mastA * mastA + mastB - mastC) },
      );
    }
  });

  it("requires an evaluated integer on unfiltered limits and keeps the substitution slips", () => {
    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(problem.acceptableAnswers).toEqual([ans]);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      for (const accepted of [ans, `(${ans})`, `x = ${ans}`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        expect(diagnoseMistake(problem, slip.answer)?.patternId).toBe(slip.id);
      }
      const twin = generateFreshTwin(problem, 9100 + expressions.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    const seenPolynomialSlips = new Set<string>();
    for (let seed = 1; seed <= 12; seed += 1) {
      const warm = generateProblem("limits-continuity", seed, 1);
      const warmParts = warm.prompt.match(
        /^Evaluate \$\\lim_\{x \\to (\d+)\} \((?:(\d+)x|x) \+ (\d+)\)\$\.$/,
      );
      expect(warm.patternId).toBe("limit-polynomial");
      expect(warm.difficulty).toBe(1);
      expect(warmParts, warm.prompt).toBeTruthy();
      const warmA = Number(warmParts?.[1]);
      const warmM = warmParts?.[2] ? Number(warmParts[2]) : 1;
      const warmB = Number(warmParts?.[3]);
      expectEvaluatedInteger(warm, [`${warmM}*${warmA}+${warmB}`], [
        { id: "limit-dropped-constant", answer: String(warmM * warmA) },
      ]);

      const removable = generateProblem("limits-continuity", seed, 2, "limit-removable");
      const removableParts = removable.prompt.match(
        /^Evaluate \$\\lim_\{x \\to (\d+)\} \\dfrac\{x\^2 - (\d+)\}\{x - \1\}\$\.$/,
      );
      expect(removable.patternId).toBe("limit-removable");
      expect(removable.difficulty).toBe(2);
      expect(removableParts, removable.prompt).toBeTruthy();
      const hole = Number(removableParts?.[1]);
      expect(Number(removableParts?.[2])).toBe(hole * hole);
      expectEvaluatedInteger(removable, [`${hole}+${hole}`], [
        { id: "limit-plugged-hole", answer: "0" },
      ]);

      const poly = generateProblem("limits-continuity", seed, 2, "limit-polynomial");
      const polyParts = poly.prompt.match(
        /^Evaluate \$\\lim_\{x \\to (\d+)\} \((?:(\d+))?x\^2 \+ (?:(\d+))?x\)\$\.$/,
      );
      expect(poly.patternId).toBe("limit-polynomial");
      expect(poly.difficulty).toBe(2);
      expect(polyParts, poly.prompt).toBeTruthy();
      const x0 = Number(polyParts?.[1]);
      const coeff = polyParts?.[2] ? Number(polyParts[2]) : 1;
      const linear = polyParts?.[3] ? Number(polyParts[3]) : 1;
      const expression = `${coeff}*${x0}^2+${linear}*${x0}`;
      const candidates = [
        { id: "limit-dropped-square", answer: String(coeff * x0 + linear) },
        { id: "limit-dropped-linear", answer: String(coeff * x0 * x0) },
      ];
      const kept: { id: string; answer: string }[] = [];
      for (const slip of candidates) {
        if (checkMathAnswer(slip.answer, poly.answer, poly.acceptableAnswers, "evaluated-integer")) continue;
        if (checkMathAnswer(slip.answer, expression)) continue;
        if (kept.some((earlier) => checkMathAnswer(slip.answer, earlier.answer))) continue;
        kept.push(slip);
      }
      expect(kept.length).toBeGreaterThan(0);
      for (const slip of kept) seenPolynomialSlips.add(slip.id);
      expectEvaluatedInteger(poly, [expression], kept);

      const mastery = generateProblem("limits-continuity", seed, 3);
      const masteryParts = mastery.prompt.match(
        /^Evaluate \$\\lim_\{x \\to (\d+)\} \\dfrac\{x\^3 - (\d+)\}\{x - \1\}\$\.$/,
      );
      expect(mastery.patternId).toBe("limit-difference-of-cubes");
      expect(mastery.difficulty).toBe(3);
      expect(masteryParts, mastery.prompt).toBeTruthy();
      const cubeA = Number(masteryParts?.[1]);
      expect(Number(masteryParts?.[2])).toBe(cubeA * cubeA * cubeA);
      expectEvaluatedInteger(mastery, [`3*${cubeA}^2`], [
        { id: "limit-plugged-hole", answer: "0" },
        { id: "limit-one-square-term", answer: String(cubeA * cubeA) },
      ]);
    }
    expect([...seenPolynomialSlips].sort()).toEqual(["limit-dropped-linear", "limit-dropped-square"]);
  });

  it("requires an evaluated integer on exponents and roots and keeps the root slips", () => {
    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      for (const accepted of [ans, `(${ans})`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, `0${ans}`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        expect(diagnoseMistake(problem, slip.answer)?.patternId).toBe(slip.id);
      }
      const twin = generateFreshTwin(problem, 10100 + expressions.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const warm = generateProblem("exponents-roots", seed, 1);
      const warmParts = warm.prompt.match(/^Evaluate \$\\sqrt\{(\d+)\}\$\.$/);
      expect(warm.patternId).toBe("square-root-perfect");
      expect(warm.difficulty).toBe(1);
      expect(warmParts, warm.prompt).toBeTruthy();
      const sq = Number(warmParts?.[1]);
      const root = Math.round(Math.sqrt(sq));
      expect(root * root).toBe(sq);
      expect(warm.answer).toBe(String(root));
      expectEvaluatedInteger(warm, [`sqrt(${sq})`, `\\sqrt{${sq}}`], [
        { id: "reported-radicand", answer: String(sq) },
      ]);

      const core = generateProblem("exponents-roots", seed, 2);
      const coreParts = core.prompt.match(/^Evaluate \$(\d+)\^(\d+) \+ \\sqrt\{(\d+)\}\$\.$/);
      expect(core.patternId).toBe("power-plus-sqrt");
      expect(core.difficulty).toBe(2);
      expect(coreParts, core.prompt).toBeTruthy();
      const base = Number(coreParts?.[1]);
      const exp = Number(coreParts?.[2]);
      const coreSq = Number(coreParts?.[3]);
      const rootBase = Math.round(Math.sqrt(coreSq));
      expect(rootBase * rootBase).toBe(coreSq);
      const pVal = base ** exp;
      expect(core.answer).toBe(String(pVal + rootBase));
      expectEvaluatedInteger(
        core,
        [
          `${base}^${exp}+sqrt(${coreSq})`,
          `${pVal}+${rootBase}`,
          `${pVal}+sqrt(${coreSq})`,
          `${base}^${exp}+${rootBase}`,
        ],
        [
          { id: "multiplied-base-by-exponent", answer: String(base * exp + rootBase) },
          { id: "added-the-radicand", answer: String(pVal + coreSq) },
        ],
      );

      const legacy = generateProblem("exponents-roots", seed);
      const legacyParts = legacy.prompt.match(/^Evaluate \$(\d+)\^(\d+) \+ \\sqrt\{(\d+)\}\$\.$/);
      expect(legacy.patternId).toBe("power-plus-sqrt");
      expect(legacy.difficulty).toBeUndefined();
      expect(legacyParts, legacy.prompt).toBeTruthy();
      const legBase = Number(legacyParts?.[1]);
      const legExp = Number(legacyParts?.[2]);
      const legSq = Number(legacyParts?.[3]);
      const legRoot = Math.round(Math.sqrt(legSq));
      expect(legRoot * legRoot).toBe(legSq);
      const legPow = legBase ** legExp;
      expect(legacy.answer).toBe(String(legPow + legRoot));
      expectEvaluatedInteger(
        legacy,
        [
          `${legBase}^${legExp}+sqrt(${legSq})`,
          `${legPow}+${legRoot}`,
          `${legPow}+sqrt(${legSq})`,
          `${legBase}^${legExp}+${legRoot}`,
        ],
        [
          { id: "multiplied-base-by-exponent", answer: String(legBase * legExp + legRoot) },
          { id: "added-the-radicand", answer: String(legPow + legSq) },
        ],
      );

      const mastery = generateProblem("exponents-roots", seed, 3);
      const masteryParts = mastery.prompt.match(/^Evaluate \$(\d+)\^3 \+ \\sqrt\{(\d+)\}\$\.$/);
      expect(mastery.patternId).toBe("cube-plus-square-root");
      expect(mastery.difficulty).toBe(3);
      expect(masteryParts, mastery.prompt).toBeTruthy();
      const mastBase = Number(masteryParts?.[1]);
      const mastSq = Number(masteryParts?.[2]);
      const mastRoot = Math.round(Math.sqrt(mastSq));
      expect(mastRoot * mastRoot).toBe(mastSq);
      const cube = mastBase ** 3;
      expect(mastery.answer).toBe(String(cube + mastRoot));
      expectEvaluatedInteger(
        mastery,
        [
          `${mastBase}^3+sqrt(${mastSq})`,
          `${cube}+${mastRoot}`,
          `${cube}+sqrt(${mastSq})`,
          `${mastBase}^3+${mastRoot}`,
        ],
        [
          { id: "added-the-radicand", answer: String(cube + mastSq) },
          { id: "squared-instead-of-cubed", answer: String(mastBase * mastBase + mastRoot) },
        ],
      );
    }
  });

  it("requires an evaluated integer on signed arithmetic and keeps the sign slips", () => {
    function leadingZero(ans: string): string {
      return ans.startsWith("-") ? `-0${ans.slice(1)}` : `0${ans}`;
    }

    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      for (const accepted of [ans, `(${ans})`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, leadingZero(ans), `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        expect(diagnoseMistake(problem, slip.answer)?.patternId, slip.id).toBe(slip.id);
      }
      const twin = generateFreshTwin(problem, 11100 + expressions.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const warm = generateProblem("signed-arithmetic", seed, 1);
      const warmParts = warm.prompt.match(/^Evaluate \$(\d+) \+ \(-(\d+)\)\$\.$/);
      expect(warm.patternId).toBe("add-a-negative");
      expect(warm.difficulty).toBe(1);
      expect(warmParts, warm.prompt).toBeTruthy();
      const warmA = Number(warmParts?.[1]);
      const warmB = Number(warmParts?.[2]);
      expect(warm.answer).toBe(String(warmA - warmB));
      expectEvaluatedInteger(
        warm,
        [`${warmA}+(-${warmB})`, `${warmA}-${warmB}`],
        [{ id: "added-the-absolute-value", answer: String(warmA + warmB) }],
      );

      const subtract = generateProblem("signed-arithmetic", seed, 2, "subtract-negative");
      const subtractParts = subtract.prompt.match(/^Evaluate \$(-?\d+) - \(-(\d+)\)\$\.$/);
      expect(subtract.patternId).toBe("subtract-negative");
      expect(subtract.difficulty).toBe(2);
      expect(subtractParts, subtract.prompt).toBeTruthy();
      const subA = Number(subtractParts?.[1]);
      const subB = Number(subtractParts?.[2]);
      expect(subtract.answer).toBe(String(subA + subB));
      expectEvaluatedInteger(
        subtract,
        [`${subA}-(-${subB})`, `${subA}+${subB}`],
        [{ id: "subtracted-the-positive", answer: String(subA - subB) }],
      );

      const productMinus = generateProblem("signed-arithmetic", seed, 2, "negative-product-minus");
      const productParts = productMinus.prompt.match(
        /^Evaluate \$\((-?\d+)\) \\times \((-?\d+)\) - (\d+)\$\.$/,
      );
      expect(productMinus.patternId).toBe("negative-product-minus");
      expect(productMinus.difficulty).toBe(2);
      expect(productParts, productMinus.prompt).toBeTruthy();
      const prodA = Number(productParts?.[1]);
      const prodB = Number(productParts?.[2]);
      const prodC = Number(productParts?.[3]);
      const product = prodA * prodB;
      expect(productMinus.answer).toBe(String(product - prodC));
      expectEvaluatedInteger(
        productMinus,
        [`(${prodA})*(${prodB})-${prodC}`, `${product}-${prodC}`],
        [{ id: "same-signs-as-negative", answer: String(-product - prodC) }],
      );

      const mastery = generateProblem("signed-arithmetic", seed, 3);
      const masteryParts = mastery.prompt.match(
        /^Evaluate \$\(-(\d+)\) \\times \(-(\d+)\) - \(-(\d+)\)\$\.$/,
      );
      expect(mastery.patternId).toBe("negative-product-minus-negative");
      expect(mastery.difficulty).toBe(3);
      expect(masteryParts, mastery.prompt).toBeTruthy();
      const mastA = Number(masteryParts?.[1]);
      const mastB = Number(masteryParts?.[2]);
      const mastC = Number(masteryParts?.[3]);
      const mastProduct = mastA * mastB;
      expect(mastery.answer).toBe(String(mastProduct + mastC));
      const kept = [
        { id: "subtracted-instead-of-adding-negative", answer: String(mastProduct - mastC) },
      ];
      if (mastProduct !== mastC) {
        kept.push({ id: "same-signs-as-negative", answer: String(-mastProduct + mastC) });
      }
      expectEvaluatedInteger(
        mastery,
        [`(-${mastA})*(-${mastB})-(-${mastC})`, `${mastProduct}+${mastC}`],
        kept,
      );
    }
  });

  it("requires an evaluated integer on multi-digit arithmetic and keeps the place slips", () => {
    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      const accepted = [ans, `(${ans})`];
      if (Number(ans) >= 1000) {
        const grouped = Number(ans).toLocaleString("en-US");
        expect(grouped).toContain(",");
        accepted.push(grouped);
      }
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          attempt,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), attempt).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, `0${ans}`, `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        expect(diagnoseMistake(problem, slip.answer)?.patternId, slip.id).toBe(slip.id);
      }
      const twin = generateFreshTwin(problem, 13100 + expressions.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    const specs = [
      { patternId: "multi-digit-multiply-small", level: 1 as const, op: "product" as const },
      { patternId: "multi-digit-subtract-small", level: 1 as const, op: "difference" as const },
      {
        patternId: "multi-digit-multiply",
        level: 2 as const,
        op: "product" as const,
        expanded: true,
      },
      { patternId: "multi-digit-subtract", level: 2 as const, op: "difference" as const },
      { patternId: "multi-digit-multiply-large", level: 3 as const, op: "product" as const },
      { patternId: "multi-digit-subtract-regroup", level: 3 as const, op: "difference" as const },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const problem = generateProblem("multi-digit-ops", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        const product = problem.prompt.match(/^Compute \$(\d+) \\times (\d+)\$\.$/);
        const difference = problem.prompt.match(/^Compute \$(\d+) - (\d+)\$\.$/);
        if (spec.op === "product") {
          expect(product, problem.prompt).toBeTruthy();
          const a = Number(product?.[1]);
          const b = Number(product?.[2]);
          expect(problem.answer, label).toBe(String(a * b));
          const expressions = [`${a}*${b}`];
          if ("expanded" in spec && spec.expanded) expressions.push(`${a}*10+${a}*(${b}-10)`);
          const partial =
            spec.patternId === "multi-digit-multiply-small" ? a * (b - 1) : a * (b - 10);
          expectEvaluatedInteger(problem, expressions, [
            { id: "dropped-ones-partial", answer: String(partial) },
          ]);
        } else {
          expect(difference, problem.prompt).toBeTruthy();
          const a = Number(difference?.[1]);
          const b = Number(difference?.[2]);
          expect(problem.answer, label).toBe(String(a - b));
          expectEvaluatedInteger(problem, [`${a}-${b}`], [
            { id: "regroup-off-by-ten", answer: String(a - b + 10) },
          ]);
        }
      }
    }
  });

  it("requires an evaluated decimal on decimal place-value and keeps the place slips", () => {
    function decimalFraction(answer: string): string {
      if (!answer.includes(".")) return `${answer}/1`;
      const [whole = "0", frac = ""] = answer.split(".");
      const denom = 10 ** frac.length;
      const numer = Number(whole) * denom + Number(frac);
      return `${numer}/${denom}`;
    }

    function expectEvaluatedDecimal(problem: GeneratedProblem, expression: string, siblingId: string) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-decimal");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated decimal");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        siblingId,
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expression);

      const accepted = [ans, `(${ans})`, `\\left(${ans}\\right)`, `+${ans}`, ...problem.acceptableAnswers];
      if (/^0\.\d+$/.test(ans)) accepted.push(ans.slice(1));
      if (/^\d+\.0+$/.test(ans)) accepted.push(String(Number(ans)));
      if (/^\d+$/.test(ans)) accepted.push(`${ans}.0`);
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          attempt,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), attempt).toBeNull();
      }

      const rejected = [
        expression,
        decimalFraction(ans),
        `x=${ans}`,
        `n=${ans}`,
        `0${ans}`,
        `((${ans}))`,
      ];
      for (const unfinished of rejected) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      const noted = diagnoseMistake(problem, expression);
      expect(noted?.patternId, expression).toBe("expression-left-unevaluated");
      expect(noted?.diagnosis ?? "", expression).not.toMatch(/\d/);
      expect(noted?.diagnosis ?? "", expression).not.toContain(ans);
      expect(noted?.diagnosis ?? "", expression).toMatch(/unevaluated expression/);
      expectCleanMath(noted?.diagnosis ?? "");
      const sibling = problem.mistakePatterns?.find((item) => item.id === siblingId);
      expect(diagnoseMistake(problem, sibling?.answer ?? "")?.patternId, siblingId).toBe(siblingId);

      const twin = generateFreshTwin(problem, 15100 + expression.length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-decimal");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    const specs = [
      { patternId: "decimal-add-tenths", level: 1 as const, siblingId: "dropped-decimal-point" },
      { patternId: "decimal-align-add", level: 2 as const, siblingId: "misaligned-decimal" },
      { patternId: "decimal-place-multiply", level: 2 as const, siblingId: "counted-one-decimal-place" },
      { patternId: "decimal-multiply-places", level: 3 as const, siblingId: "counted-two-decimal-places" },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const problem = generateProblem("decimal-place-ops", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        const added = problem.prompt.match(/\$(\d+\.\d+) \+ (\d+\.\d+)\$/);
        const product = problem.prompt.match(/\$(\d+\.\d+) \\times (\d+\.\d+)\$/);
        const expression = added
          ? `${added[1]}+${added[2]}`
          : product
            ? `${product[1]}*${product[2]}`
            : "";
        expect(expression, problem.prompt).not.toBe("");
        expectEvaluatedDecimal(problem, expression, spec.siblingId);
      }
    }
  });

  it("requires an evaluated decimal on pi approximations and keeps the geometry slips", () => {
    function decimalFraction(answer: string): string {
      if (!answer.includes(".")) return `${answer}/1`;
      const [whole = "0", frac = ""] = answer.split(".");
      const denom = 10 ** frac.length;
      const numer = Number(whole) * denom + Number(frac);
      return `${numer}/${denom}`;
    }

    function expectPiDecimal(
      problem: GeneratedProblem,
      expressions: string[],
      siblingIds: string[],
    ) {
      const ans = problem.answer;
      expect(problem.formatConstraint).toBe("evaluated-decimal");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated decimal");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...siblingIds,
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);

      const accepted = [ans, `(${ans})`, `\\left(${ans}\\right)`, `+${ans}`, ...problem.acceptableAnswers];
      if (/^\d+\.\d$/.test(ans)) accepted.push(`${ans}0`);
      if (/^\d+$/.test(ans)) accepted.push(`${ans}.0`);
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          attempt,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), attempt).toBeNull();
      }

      const rejected = [
        ...expressions,
        decimalFraction(ans),
        `x=${ans}`,
        `n=${ans}`,
        `0${ans}`,
        `((${ans}))`,
        `${ans}.`,
      ];
      for (const unfinished of rejected) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const siblingId of siblingIds) {
        const sibling = problem.mistakePatterns?.find((item) => item.id === siblingId);
        expect(diagnoseMistake(problem, sibling?.answer ?? "")?.patternId, siblingId).toBe(siblingId);
      }

      const twin = generateFreshTwin(problem, 16100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-decimal");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    const specs = [
      { nodeId: "circles", patternId: "circle-area", level: 2 as const, siblingIds: ["diameter-instead-of-radius"] },
      {
        nodeId: "circles",
        patternId: "circle-circumference",
        level: 2 as const,
        siblingIds: ["diameter-instead-of-radius"],
      },
      {
        nodeId: "circles",
        patternId: "circle-area-from-diameter",
        level: 3 as const,
        siblingIds: ["squared-the-diameter", "circumference-instead-of-area"],
      },
      {
        nodeId: "surface-area-volume",
        patternId: "cylinder-volume",
        level: 2 as const,
        siblingIds: ["cylinder-forgot-height", "cylinder-used-diameter"],
      },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        const radius = problem.prompt.match(/radius \$r = (\d+)\$/);
        const diameter = problem.prompt.match(/diameter \$(\d+)\$/);
        const cylinder = problem.prompt.match(/radius \$(\d+)\$ and height \$(\d+)\$/);
        let expressions: string[] = [];
        if (spec.patternId === "circle-area" && radius?.[1]) {
          expressions = [`3.14*${radius[1]}*${radius[1]}`, `3.14*${radius[1]}^2`];
        } else if (spec.patternId === "circle-circumference" && radius?.[1]) {
          expressions = [`2*3.14*${radius[1]}`, `3.14*2*${radius[1]}`];
        } else if (spec.patternId === "circle-area-from-diameter" && diameter?.[1]) {
          const r = Number(diameter[1]) / 2;
          expressions = [`3.14*${r}*${r}`, `3.14*${r}^2`];
        } else if (cylinder?.[1] && cylinder[2]) {
          expressions = [
            `3.14*${cylinder[1]}*${cylinder[1]}*${cylinder[2]}`,
            `3.14*${cylinder[1]}^2*${cylinder[2]}`,
          ];
        }
        expect(expressions, problem.prompt).not.toEqual([]);
        expectPiDecimal(problem, expressions, spec.siblingIds);
      }
    }
  });

  it("requires an evaluated result on percent basics and percent change", () => {
    function expectEvaluatedPercent(
      problem: GeneratedProblem,
      expressions: string[],
      siblingIds: string[],
      decimal: boolean,
    ) {
      const ans = problem.answer;
      expect(expressions.length).toBeGreaterThan(0);
      expect(problem.formatConstraint).toBe(decimal ? "evaluated-decimal" : "evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe(
        decimal ? "Format: evaluated decimal" : "Format: evaluated number",
      );
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...siblingIds,
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);

      const accepted = [ans, `(${ans})`, ...problem.acceptableAnswers];
      if (decimal) accepted.push(`$${ans}`);
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          attempt,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), attempt).toBeNull();
      }

      const rejected = [...expressions, `0${ans}`, `((${ans}))`];
      if (decimal) rejected.push(`x=${ans}`);
      for (const unfinished of rejected) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const matchesSlip = checkMathAnswer(unfinished, expressions[0] ?? "");
        if (unfinished !== expressions[0] && !matchesSlip) continue;
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const siblingId of siblingIds) {
        const sibling = problem.mistakePatterns?.find((item) => item.id === siblingId);
        expect(diagnoseMistake(problem, sibling?.answer ?? "")?.patternId, siblingId).toBe(siblingId);
      }

      const twin = generateFreshTwin(problem, 17100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe(problem.formatConstraint);
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    function percentOfExpressions(problem: GeneratedProblem): string[] {
      const ofWhole = problem.prompt.match(/What is \$(\d+)\\%\$ of \$(\d+)\$\?/);
      if (!ofWhole?.[1] || !ofWhole[2]) return [];
      const pct = Number(ofWhole[1]);
      const whole = ofWhole[2];
      const slip =
        problem.patternId === "percent-of-friendly"
          ? pct === 50
            ? `${whole}/2`
            : `${whole}/10`
          : `(${pct}/100)*${whole}`;
      return [...new Set([slip, `${pct / 100}*${whole}`, `(${pct}/100)*${whole}`])];
    }

    function missingWholeExpressions(problem: GeneratedProblem): string[] {
      const missing = problem.prompt.match(/\$(\d+)\$ is \$(\d+)\\%\$ of what number\?/);
      if (!missing?.[1] || !missing[2]) return [];
      return [`${missing[1]}*100/${missing[2]}`];
    }

    function discountExpressions(problem: GeneratedProblem): string[] {
      const off = problem.prompt.match(/A \$\\\$(\d+)\$ item is \$(\d+)\\%\$ off/);
      if (!off?.[1] || !off[2]) return [];
      const price = Number(off[1]);
      const disc = Number(off[2]);
      return [`${price}-${(price * disc) / 100}`, `${price}*(1-${disc}/100)`];
    }

    function increaseExpressions(problem: GeneratedProblem): string[] {
      const raised = problem.prompt.match(/A \$\\\$(\d+)\$ item increases by \$(\d+)\\%\$/);
      if (!raised?.[1] || !raised[2]) return [];
      const price = Number(raised[1]);
      const pct = Number(raised[2]);
      return [`${price}+${(price * pct) / 100}`, `${price}*(1+${pct}/100)`];
    }

    const basics = [
      { patternId: "percent-of-friendly", level: 1 as const, siblings: ["percent-as-multiplier"] },
      {
        patternId: "percent-of-whole",
        level: 2 as const,
        siblings: ["percent-as-multiplier", "percent-shifted-decimal"],
      },
      { patternId: "percent-missing-whole", level: 3 as const, siblings: ["copied-the-part"] },
    ];
    for (const spec of basics) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("percent-basics", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        const expressions =
          spec.patternId === "percent-missing-whole"
            ? missingWholeExpressions(problem)
            : percentOfExpressions(problem);
        expect(expressions, problem.prompt).not.toEqual([]);
        expectEvaluatedPercent(problem, expressions, spec.siblings, false);
      }
    }

    const change = [
      { patternId: "percent-off-ten", level: 1 as const, siblings: ["reported-discount-amount"] },
      {
        patternId: "percent-discount",
        level: 2 as const,
        siblings: ["reported-discount-amount", "increased-by-the-percent"],
      },
      { patternId: "percent-increase", level: 3 as const, siblings: ["reported-increase-amount"] },
    ];
    let sawDecimalSale = false;
    for (const spec of change) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("percent-change", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        if (problem.answer.includes(".")) {
          sawDecimalSale = true;
          expect(problem.answer, label).toMatch(/^\d+\.\d+$/);
        }
        const expressions =
          spec.patternId === "percent-increase"
            ? increaseExpressions(problem)
            : discountExpressions(problem);
        expect(expressions, problem.prompt).not.toEqual([]);
        expectEvaluatedPercent(problem, expressions, spec.siblings, true);
      }
    }

    let sale425: GeneratedProblem | null = null;
    for (let seed = 1; seed <= 240 && !sale425; seed += 1) {
      const problem = generateProblem("percent-change", seed, 2, "percent-discount");
      if (problem.answer === "42.5") sale425 = problem;
    }
    expect(sale425?.answer).toBe("42.5");
    expect(sale425?.patternId).toBe("percent-discount");
    if (sale425) {
      sawDecimalSale = true;
      expectEvaluatedPercent(
        sale425,
        discountExpressions(sale425),
        ["reported-discount-amount", "increased-by-the-percent"],
        true,
      );
    }
    expect(sawDecimalSale).toBe(true);
  });

  it("names an unreduced radian and accepts the reduced form", () => {
    for (const patternId of ["straight-angle-radians", "degrees-to-radians", "obtuse-radians"] as const) {
      const level = patternId === "straight-angle-radians" ? 1 : patternId === "obtuse-radians" ? 3 : 2;
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem("unit-circle-radians", seed, level, patternId);
        expect(problem.formatConstraint).toBe("exact-radian");
        expect(describeExpectedFormat(problem)).toBe("Format: exact radian");
        const slip = problem.mistakePatterns?.find((item) => item.id === "radians-left-unreduced");
        expect(slip).toBeTruthy();
        expect(slip?.diagnosis ?? "").not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "").not.toContain(problem.answer);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId).toBe("radians-left-unreduced");
        expect(diagnoseMistake(problem, problem.answer)).toBeNull();
        expect(checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers)).toBe(true);
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers, problem.formatConstraint),
        ).toBe(false);
        expectCleanMath(slip?.diagnosis ?? "");
      }
    }
  });

  it("names an unsimplified trig value and accepts the exact form", () => {
    for (const patternId of ["unit-circle-sine", "unit-circle-cosine"] as const) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("unit-circle-radians", seed, 2, patternId);
        expect(problem.formatConstraint).toBe("exact-trig");
        expect(describeExpectedFormat(problem)).toBe("Format: exact value");
        const slip = problem.mistakePatterns?.find((item) => item.id === "trig-left-unsimplified");
        expect(slip).toBeTruthy();
        expect(slip?.diagnosis ?? "").not.toMatch(/\d/);
        expect(slip?.diagnosis ?? "").not.toContain(problem.answer);
        expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId).toBe("trig-left-unsimplified");
        expect(diagnoseMistake(problem, problem.answer)).toBeNull();
        expect(
          checkMathAnswer(slip?.answer ?? "", problem.answer, problem.acceptableAnswers),
        ).toBe(true);
        expect(
          checkMathAnswer(
            slip?.answer ?? "",
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          ),
        ).toBe(false);
        expectCleanMath(slip?.diagnosis ?? "");
      }
    }
  });

  it("names an unsimplified radical and accepts the square-free form", () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const problem = generateProblem("rational-radical-expressions", seed, 2, "radical-simplify");
      expect(problem.formatConstraint).toBe("simplified-radical");
      expect(describeExpectedFormat(problem)).toBe("Format: simplified radical");
      const parsed = problem.answer.match(/^([2-6])√(2|3|5|6|7|10)$/);
      expect(parsed, problem.answer).toBeTruthy();
      const k = Number(parsed?.[1]);
      const n = Number(parsed?.[2]);
      const inside = k * k * n;
      const slipped = problem.mistakePatterns?.find((item) => item.id === "radical-left-unsimplified");
      expect(slipped?.answer).toBe(`√${inside}`);
      expect(slipped?.diagnosis ?? "").not.toMatch(/\d/);
      expect(diagnoseMistake(problem, `sqrt(${inside})`)?.patternId).toBe("radical-left-unsimplified");
      expect(diagnoseMistake(problem, `√${inside}`)?.patternId).toBe("radical-left-unsimplified");
      expect(diagnoseMistake(problem, `${k * k}√${n}`)?.patternId).toBe("radical-left-square-outside");
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
      expect(diagnoseMistake(problem, `${k}*sqrt(${n})`)).toBeNull();
      expect(
        checkMathAnswer(`sqrt(${inside})`, problem.answer, problem.acceptableAnswers),
      ).toBe(true);
      expect(
        checkMathAnswer(
          `sqrt(${inside})`,
          problem.answer,
          problem.acceptableAnswers,
          problem.formatConstraint,
        ),
      ).toBe(false);
      expectCleanMath(slipped?.diagnosis ?? "");
    }
  });

  it("catches an uncanceled square-quotient slip", () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const problem = generateProblem("rational-radical-expressions", seed, 3, "rational-square-cancel");
      const p = Number(problem.answer.replace(/^x \+ /, ""));
      expect(problem.formatConstraint).toBe("canceled-quotient");
      expect(diagnoseMistake(problem, `(x + ${p})^2/(x + ${p})`)?.patternId).toBe(
        "rational-left-uncanceled",
      );
      expect(diagnoseMistake(problem, `(x+${p})/1`)?.patternId).toBe("rational-left-uncanceled");
      expect(diagnoseMistake(problem, `x+${p}`)).toBeNull();
      expect(diagnoseMistake(problem, problem.answer)).toBeNull();
    }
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
    const levels = [1, 2, 3, undefined] as const;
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
        expectStandardComplex(problem, label, 12000 + seed * 10 + (level ?? 0));
      }
    }
    expect([...(seen.get("1") ?? [])]).toEqual(["complex-scale"]);
    expect([...(seen.get("3") ?? [])]).toEqual(["complex-conjugate-product"]);
    expect([...(seen.get("2") ?? [])].sort()).toEqual(["complex-add", "complex-multiply"]);
    expect([...(seen.get("omitted") ?? [])].sort()).toEqual(["complex-add", "complex-multiply"]);
  }, 30_000);

  it("requires an evaluated integer on algebra expressions and keeps the operation slips", () => {
    function leadingZero(ans: string): string {
      return ans.startsWith("-") ? `-0${ans.slice(1)}` : `0${ans}`;
    }

    function keptSiblings(
      problem: GeneratedProblem,
      unevaluated: string,
      candidates: { id: string; answer: string }[],
    ): { id: string; answer: string }[] {
      const kept: { id: string; answer: string }[] = [];
      for (const slip of candidates) {
        if (
          checkMathAnswer(
            slip.answer,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          )
        ) {
          continue;
        }
        if (checkMathAnswer(slip.answer, unevaluated)) continue;
        if (kept.some((earlier) => checkMathAnswer(slip.answer, earlier.answer))) continue;
        kept.push(slip);
      }
      return kept;
    }

    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
    ) {
      const ans = problem.answer;
      expect(expressions.length).toBeGreaterThan(0);
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      for (const accepted of [ans, `(${ans})`, `x=${ans}`]) {
        expect(
          checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
          accepted,
        ).toBe(true);
        expect(diagnoseMistake(problem, accepted), accepted).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, leadingZero(ans), `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        const noted = diagnoseMistake(problem, slip.answer);
        expect(noted?.patternId, slip.id).toBe(slip.id);
        expect(noted?.diagnosis.length ?? 0, slip.id).toBeGreaterThan(40);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      const twin = generateFreshTwin(problem, 18100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const warm = generateProblem("algebra-expressions", seed, 1, "eval-sum");
      expect(warm.patternId).toBe("eval-sum");
      expect(warm.difficulty).toBe(1);
      const warmParts = warm.prompt.match(/^Evaluate \$x \+ (\d+)\$ when \$x = (\d+)\$\.$/);
      expect(warmParts, warm.prompt).toBeTruthy();
      const added = Number(warmParts?.[1]);
      const x = Number(warmParts?.[2]);
      expect(warm.answer).toBe(String(x + added));
      expectEvaluatedInteger(warm, [`${x}+${added}`], [
        { id: "multiplied-instead-of-added", answer: String(x * added) },
      ]);

      const add = generateProblem("algebra-expressions", seed, 2, "eval-add");
      expect(add.patternId).toBe("eval-add");
      expect(add.difficulty).toBe(2);
      const addParts = add.prompt.match(/^Evaluate \$(\d+)x \+ (\d+)\$ when \$x = (\d+)\$\.$/);
      expect(addParts, add.prompt).toBeTruthy();
      const addA = Number(addParts?.[1]);
      const addB = Number(addParts?.[2]);
      const addX = Number(addParts?.[3]);
      expect(add.answer).toBe(String(addA * addX + addB));
      const addRaw = `${addA}*${addX}+${addB}`;
      expectEvaluatedInteger(
        add,
        [addRaw, `${addA * addX}+${addB}`],
        keptSiblings(add, addRaw, [
          { id: "skipped-multiplication", answer: String(addA + addX + addB) },
          { id: "forgot-the-constant", answer: String(addA * addX) },
        ]),
      );

      const sub = generateProblem("algebra-expressions", seed, 2, "eval-subtract");
      expect(sub.patternId).toBe("eval-subtract");
      expect(sub.difficulty).toBe(2);
      const subParts = sub.prompt.match(/^Evaluate \$(\d+)x - (\d+)\$ when \$x = (\d+)\$\.$/);
      expect(subParts, sub.prompt).toBeTruthy();
      const subA = Number(subParts?.[1]);
      const subB = Number(subParts?.[2]);
      const subX = Number(subParts?.[3]);
      expect(sub.answer).toBe(String(subA * subX - subB));
      const subRaw = `${subA}*${subX}-${subB}`;
      expectEvaluatedInteger(
        sub,
        [subRaw, `${subA * subX}-${subB}`],
        keptSiblings(sub, subRaw, [
          { id: "skipped-multiplication", answer: String(subA + subX - subB) },
          { id: "forgot-the-constant", answer: String(subA * subX) },
        ]),
      );

      const mastery = generateProblem("algebra-expressions", seed, 3, "eval-square-term");
      expect(mastery.patternId).toBe("eval-square-term");
      expect(mastery.difficulty).toBe(3);
      const squareParts = mastery.prompt.match(/^Evaluate \$(\d+)x\^2 - (\d+)\$ when \$x = (\d+)\$\.$/);
      expect(squareParts, mastery.prompt).toBeTruthy();
      const sqA = Number(squareParts?.[1]);
      const sqB = Number(squareParts?.[2]);
      const sqX = Number(squareParts?.[3]);
      const square = sqA * sqX * sqX;
      expect(mastery.answer).toBe(String(square - sqB));
      expectEvaluatedInteger(
        mastery,
        [`${sqA}*${sqX}^2-${sqB}`, `${square}-${sqB}`],
        [
          { id: "skipped-the-square", answer: String(sqA * sqX - sqB) },
          { id: "forgot-to-subtract", answer: String(square) },
        ],
      );
    }
  });

  it("requires an evaluated integer on factors, integers, ratios, and proportions", () => {
    function gcd(a: number, b: number): number {
      let x = Math.abs(a);
      let y = Math.abs(b);
      while (y !== 0) {
        const t = x % y;
        x = y;
        y = t;
      }
      return x;
    }

    function lcm(a: number, b: number): number {
      return (Math.abs(a) / gcd(a, b)) * Math.abs(b);
    }

    function leadingZero(ans: string): string {
      return ans.startsWith("-") ? `-0${ans.slice(1)}` : `0${ans}`;
    }

    function expectEvaluatedInteger(
      problem: GeneratedProblem,
      expressions: string[],
      kept: { id: string; answer: string }[],
      currency: boolean,
    ) {
      const ans = problem.answer;
      expect(expressions.length).toBeGreaterThan(0);
      expect(problem.formatConstraint).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem)).toBe("Format: evaluated number");
      expect(describeExpectedFormat(problem)).not.toMatch(/\d/);
      expect(problem.mistakePatterns?.map((item) => item.id)).toEqual([
        "expression-left-unevaluated",
        ...kept.map((item) => item.id),
      ]);
      expect(problem.mistakePatterns?.[0]?.answer).toBe(expressions[0]);
      const accepted = [ans, `(${ans})`, `x=${ans}`, ...problem.acceptableAnswers];
      if (currency) accepted.push(`$${ans}`);
      for (const attempt of accepted) {
        expect(
          checkMathAnswer(attempt, ans, problem.acceptableAnswers, problem.formatConstraint),
          attempt,
        ).toBe(true);
        expect(diagnoseMistake(problem, attempt), attempt).toBeNull();
      }
      for (const unfinished of [...expressions, `${ans}.0`, leadingZero(ans), `((${ans}))`]) {
        expect(
          checkMathAnswer(unfinished, ans, problem.acceptableAnswers, problem.formatConstraint),
          unfinished,
        ).toBe(false);
      }
      for (const unfinished of expressions) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, unfinished).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", unfinished).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", unfinished).not.toContain(ans);
        expect(noted?.diagnosis ?? "", unfinished).toMatch(/unevaluated expression/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const slip of kept) {
        const noted = diagnoseMistake(problem, slip.answer);
        expect(noted?.patternId, slip.id).toBe(slip.id);
        expect(noted?.diagnosis ?? "", slip.id).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", slip.id).not.toContain(ans);
        expect(noted?.diagnosis.length ?? 0, slip.id).toBeGreaterThan(40);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      const twin = generateFreshTwin(problem, 21100 + expressions.join("").length * 17 + ans.length);
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.difficulty).toBe(problem.difficulty);
      expect(twin.prompt).not.toBe(problem.prompt);
    }

    function slipsFor(problem: GeneratedProblem): {
      expressions: string[];
      kept: { id: string; answer: string }[];
      currency: boolean;
    } {
      if (problem.patternId === "factors-gcf-easy" || problem.patternId === "factors-gcf") {
        const match = problem.prompt.match(/\\text\{GCF\}\((\d+), (\d+)\)/);
        expect(match, problem.prompt).toBeTruthy();
        const a = Number(match?.[1]);
        const b = Number(match?.[2]);
        const multiple = lcm(a, b);
        if (problem.patternId === "factors-gcf-easy") {
          const k = b / a;
          expect(Number.isInteger(k)).toBe(true);
          return {
            expressions: [`${b}/${k}`],
            kept: [{ id: "lcm-instead-of-gcf", answer: String(multiple) }],
            currency: false,
          };
        }
        const p1 = a / Number(problem.answer);
        expect(Number.isInteger(p1)).toBe(true);
        return {
          expressions: [`${a}/${p1}`],
          kept: [{ id: "lcm-instead-of-gcf", answer: String(multiple) }],
          currency: false,
        };
      }
      if (problem.patternId === "factors-lcm") {
        const match = problem.prompt.match(/\\text\{LCM\}\((\d+), (\d+)\)/);
        expect(match, problem.prompt).toBeTruthy();
        const a = Number(match?.[1]);
        const b = Number(match?.[2]);
        const shared = gcd(a, b);
        return {
          expressions: [`${a}*${b}/${shared}`],
          kept: [
            { id: "product-instead-of-lcm", answer: String(a * b) },
            { id: "gcf-instead-of-lcm", answer: String(shared) },
          ],
          currency: false,
        };
      }
      if (problem.patternId === "factors-lcm-three") {
        const match = problem.prompt.match(/\\text\{LCM\}\((\d+), (\d+), (\d+)\)/);
        expect(match, problem.prompt).toBeTruthy();
        const a = Number(match?.[1]);
        const b = Number(match?.[2]);
        const c = Number(match?.[3]);
        const pair = lcm(a, b);
        return {
          expressions: [`${pair}*${c}/${gcd(pair, c)}`],
          kept: [
            { id: "product-instead-of-lcm", answer: String(a * b * c) },
            { id: "gcf-instead-of-lcm", answer: String(gcd(gcd(a, b), c)) },
          ],
          currency: false,
        };
      }
      if (
        problem.patternId === "number-line-move-right-small" ||
        problem.patternId === "number-line-move-right"
      ) {
        const match = problem.prompt.match(
          /Start at \$(-?\d+)\$ on a number line and move \$(\d+)\$ units to the right/,
        );
        expect(match, problem.prompt).toBeTruthy();
        const start = Number(match?.[1]);
        const move = Number(match?.[2]);
        return {
          expressions: [`${start}+${move}`],
          kept: [{ id: "moved-left", answer: String(start - move) }],
          currency: false,
        };
      }
      if (problem.patternId === "number-line-cross-zero-left") {
        const match = problem.prompt.match(
          /Start at \$(\d+)\$ on a number line and move \$(\d+)\$ units to the left/,
        );
        expect(match, problem.prompt).toBeTruthy();
        const start = Number(match?.[1]);
        const move = Number(match?.[2]);
        return {
          expressions: [`${start}-${move}`],
          kept: [{ id: "moved-right", answer: String(start + move) }],
          currency: false,
        };
      }
      if (problem.patternId === "unit-rate-speed") {
        const match = problem.prompt.match(/\$(\d+)\$ miles in \$(\d+)\$ hours/);
        expect(match, problem.prompt).toBeTruthy();
        const miles = Number(match?.[1]);
        const hours = Number(match?.[2]);
        return {
          expressions: [`${miles}/${hours}`],
          kept: [{ id: "subtracted-instead-of-divided", answer: String(miles - hours) }],
          currency: false,
        };
      }
      if (problem.patternId === "unit-rate-hourly") {
        const match = problem.prompt.match(/earn \$\\\$(\d+)\$ for \$(\d+)\$ hours/);
        expect(match, problem.prompt).toBeTruthy();
        const pay = Number(match?.[1]);
        const hours = Number(match?.[2]);
        expect(problem.acceptableAnswers).toContain(`$${problem.answer}`);
        return {
          expressions: [`${pay}/${hours}`],
          kept: [{ id: "subtracted-instead-of-divided", answer: String(pay - hours) }],
          currency: true,
        };
      }
      if (problem.patternId === "unit-rate-scale") {
        const pack = problem.prompt.match(/\$(\d+)\$ tickets cost \$\\\$(\d+)\$/);
        const other = problem.prompt.match(/what do \$(\d+)\$ tickets cost/);
        expect(pack, problem.prompt).toBeTruthy();
        expect(other, problem.prompt).toBeTruthy();
        const count = Number(pack?.[1]);
        const total = Number(pack?.[2]);
        const wanted = Number(other?.[1]);
        expect(problem.acceptableAnswers).toContain(`$${problem.answer}`);
        return {
          expressions: [`${total}/${count}*${wanted}`],
          kept: [{ id: "reused-pack-price", answer: String(total) }],
          currency: true,
        };
      }
      if (problem.patternId === "proportion-double" || problem.patternId === "solve-proportion-scale") {
        const match = problem.prompt.match(/\$\\frac\{(\d+)\}\{(\d+)\} = \\frac\{x\}\{(\d+)\}/);
        expect(match, problem.prompt).toBeTruthy();
        const a = Number(match?.[1]);
        const b = Number(match?.[2]);
        const d = Number(match?.[3]);
        expect(problem.acceptableAnswers).toContain(`x = ${problem.answer}`);
        if (problem.patternId === "proportion-double") {
          expect(d).toBe(b * 2);
          return {
            expressions: [`${a}*2`],
            kept: [{ id: "added-the-scale-gap", answer: String(a + b) }],
            currency: false,
          };
        }
        const k = d / b;
        expect(Number.isInteger(k)).toBe(true);
        return {
          expressions: [`${a}*${k}`],
          kept: [{ id: "added-the-scale-gap", answer: String(a + (d - b)) }],
          currency: false,
        };
      }
      const match = problem.prompt.match(/\$\\frac\{(\d+)\}\{x\} = \\frac\{(\d+)\}\{(\d+)\}/);
      expect(problem.patternId).toBe("proportion-unknown-denominator");
      expect(match, problem.prompt).toBeTruthy();
      const a = Number(match?.[1]);
      const c = Number(match?.[2]);
      const d = Number(match?.[3]);
      expect(problem.acceptableAnswers).toContain(`x = ${problem.answer}`);
      return {
        expressions: [`${a}*${d}/${c}`],
        kept: [{ id: "forgot-to-divide", answer: String(a * d) }],
        currency: false,
      };
    }

    const specs = [
      { nodeId: "factors-multiples", level: 1 as const, patternId: "factors-gcf-easy" },
      { nodeId: "factors-multiples", level: 2 as const, patternId: "factors-gcf" },
      { nodeId: "factors-multiples", level: 2 as const, patternId: "factors-lcm" },
      { nodeId: "factors-multiples", level: 3 as const, patternId: "factors-lcm-three" },
      { nodeId: "integers-negatives", level: 1 as const, patternId: "number-line-move-right-small" },
      { nodeId: "integers-negatives", level: 2 as const, patternId: "number-line-move-right" },
      { nodeId: "integers-negatives", level: 3 as const, patternId: "number-line-cross-zero-left" },
      { nodeId: "ratios-rates", level: 1 as const, patternId: "unit-rate-speed" },
      { nodeId: "ratios-rates", level: 2 as const, patternId: "unit-rate-hourly" },
      { nodeId: "ratios-rates", level: 3 as const, patternId: "unit-rate-scale" },
      { nodeId: "proportions", level: 1 as const, patternId: "proportion-double" },
      { nodeId: "proportions", level: 2 as const, patternId: "solve-proportion-scale" },
      { nodeId: "proportions", level: 3 as const, patternId: "proportion-unknown-denominator" },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.difficulty, label).toBe(spec.level);
        const built = slipsFor(problem);
        expectEvaluatedInteger(problem, built.expressions, built.kept, built.currency);
      }
    }
  });

  it("requires an evaluated integer on linear equations and separates unfinished arithmetic from sibling slips", () => {
    const levels = [1, 2, 3, undefined] as const;
    const nodes = ["one-step-equations", "two-step-equations", "multi-step-equations"] as const;
    const seen = new Set<string>();
    for (const nodeId of nodes) {
      for (const level of levels) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          seen.add(`${nodeId}:${problem.patternId}`);
          expect(problem.formatConstraint, label).toBe("evaluated-integer");
          expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
          const ans = problem.answer;
          for (const accepted of [ans, `x = ${ans}`, `x=${ans}`]) {
            expect(
              checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
              `${label} ${accepted}`,
            ).toBe(true);
            expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
          }
          const slips = problem.mistakePatterns ?? [];
          expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
          const unfinished = slips[0]!;
          expect(
            checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers),
            `${label} ${unfinished.answer}`,
          ).toBe(true);
          expect(
            checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${unfinished.answer}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
            "expression-left-unevaluated",
          );
          const siblings = slips.filter((item) => item.id !== "expression-left-unevaluated");
          expect(siblings.length, label).toBeGreaterThan(0);
          for (const mistake of siblings) {
            expect(
              checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
              `${label} ${mistake.id}`,
            ).toBe(false);
            expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
            expect(diagnoseMistake(problem, `x = ${mistake.answer}`)?.patternId, `${label} ${mistake.id}`).toBe(
              mistake.id,
            );
            expect(checkMathAnswer(unfinished.answer, mistake.answer), `${label} ${mistake.id}`).toBe(false);
          }
          for (const mistake of slips) {
            expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
            expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
            expectCleanMath(mistake.diagnosis);
            for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
              expect(
                mentorTextReveals(mistake.diagnosis, canonical),
                `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
              ).toBe(false);
            }
          }
        }
      }
    }
    expect([...seen].sort()).toEqual([
      "multi-step-equations:multi-step-both-sides",
      "multi-step-equations:multi-step-distribute",
      "one-step-equations:one-step-add",
      "one-step-equations:one-step-divide",
      "one-step-equations:one-step-multiply",
      "one-step-equations:one-step-subtract",
      "two-step-equations:two-step-add",
      "two-step-equations:two-step-negative-coeff",
      "two-step-equations:two-step-subtract",
    ]);
  });

  it("requires an evaluated integer on geometry answers, including a wrapped degree or unit", () => {
    const specs = [
      { nodeId: "perimeter-area", level: 1 as const, patternId: "square-perimeter" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "rectangle-area" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "triangle-area" },
      { nodeId: "perimeter-area", level: 3 as const, patternId: "rectangle-missing-width" },
      { nodeId: "angles-triangles", level: 1 as const, patternId: "angle-complement" },
      { nodeId: "angles-triangles", level: 2 as const, patternId: "triangle-third-angle" },
      { nodeId: "angles-triangles", level: 3 as const, patternId: "triangle-exterior-angle" },
      { nodeId: "pythagorean-theorem", level: 1 as const, patternId: "pythagorean-hypotenuse-friendly" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-hypotenuse" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-leg" },
      { nodeId: "pythagorean-theorem", level: 3 as const, patternId: "pythagorean-missing-leg" },
      { nodeId: "parallel-transversals", level: 1 as const, patternId: "transversal-corresponding-easy" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-corresponding" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-alternate" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-consecutive" },
      { nodeId: "parallel-transversals", level: 3 as const, patternId: "transversal-consecutive-interior" },
      { nodeId: "similar-triangles", level: 1 as const, patternId: "similar-double-height" },
      { nodeId: "similar-triangles", level: 2 as const, patternId: "similar-missing-side" },
      { nodeId: "similar-triangles", level: 3 as const, patternId: "similar-smaller-height" },
    ];
    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        seen.add(`${spec.nodeId}:${problem.patternId}`);
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const ans = problem.answer;
        const accepted = [
          ans,
          `${ans}°`,
          `(${ans}°)`,
          `(${ans})°`,
          `${ans} degrees`,
          `(${ans} degrees)`,
          `${ans} deg`,
          `${ans} cm^2`,
          `(${ans} cm^2)`,
          `c = ${ans}`,
          `b = ${ans}`,
          `(c = ${ans})`,
          `(b = ${ans})`,
          `(x = ${ans}°)`,
          ...problem.acceptableAnswers,
        ];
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
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers),
          `${label} ${unfinished.answer}`,
        ).toBe(true);
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${unfinished.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        expect(diagnoseMistake(problem, unfinished.answer)?.diagnosis, label).toMatch(
          /unevaluated expression/,
        );
        if (spec.patternId === "angle-complement") {
          const supplement = slips.find((item) => item.id === "used-the-supplement");
          expect(supplement?.diagnosis, label).toMatch(/supplement/i);
          expect(supplement?.diagnosis, label).toContain("90");
        }
        const canonicals = [problem.answer, ...problem.acceptableAnswers];
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expectCleanMath(mistake.diagnosis);
          expect(
            checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of canonicals) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
            ).toBe(false);
          }
        }
        const twin = generateFreshTwin(problem, 41000 + seed * 19 + spec.level);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
      }
    }
    expect([...seen].sort()).toEqual([
      "angles-triangles:angle-complement",
      "angles-triangles:triangle-exterior-angle",
      "angles-triangles:triangle-third-angle",
      "parallel-transversals:transversal-alternate",
      "parallel-transversals:transversal-consecutive",
      "parallel-transversals:transversal-consecutive-interior",
      "parallel-transversals:transversal-corresponding",
      "parallel-transversals:transversal-corresponding-easy",
      "perimeter-area:rectangle-area",
      "perimeter-area:rectangle-missing-width",
      "perimeter-area:square-perimeter",
      "perimeter-area:triangle-area",
      "pythagorean-theorem:pythagorean-hypotenuse",
      "pythagorean-theorem:pythagorean-hypotenuse-friendly",
      "pythagorean-theorem:pythagorean-leg",
      "pythagorean-theorem:pythagorean-missing-leg",
      "similar-triangles:similar-double-height",
      "similar-triangles:similar-missing-side",
      "similar-triangles:similar-smaller-height",
    ]);
  }, 20_000);

  it("requires an evaluated integer on mixed geometry and stats diagnoses", () => {
    const specs = [
      { nodeId: "circles", level: 1 as const, patternId: "circle-diameter" },
      { nodeId: "stats-probability", level: 1 as const, patternId: "stats-mean-three" },
      { nodeId: "stats-probability", level: 2 as const, patternId: "stats-mean-four" },
      { nodeId: "distance-midpoint", level: 1 as const, patternId: "horizontal-distance" },
      { nodeId: "distance-midpoint", level: 2 as const, patternId: "coordinate-distance" },
      { nodeId: "surface-area-volume", level: 1 as const, patternId: "cube-volume" },
      { nodeId: "surface-area-volume", level: 2 as const, patternId: "prism-volume" },
      { nodeId: "surface-area-volume", level: 2 as const, patternId: "prism-surface-area" },
      { nodeId: "surface-area-volume", level: 3 as const, patternId: "prism-missing-height" },
      { nodeId: "right-triangle-trig", level: 2 as const, patternId: "trig-thirty-sixty-hypotenuse" },
      { nodeId: "right-triangle-trig", level: 3 as const, patternId: "trig-cosine-side" },
    ];
    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        seen.add(`${spec.nodeId}:${problem.patternId}`);
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        const ans = problem.answer;
        for (const accepted of [ans, `x = ${ans}`]) {
          expect(
            checkMathAnswer(accepted, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${accepted}`,
          ).toBe(true);
          expect(diagnoseMistake(problem, accepted), `${label} ${accepted}`).toBeNull();
        }
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        const unfinished = slips[0]!;
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers),
          `${label} ${unfinished.answer}`,
        ).toBe(true);
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${unfinished.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        expect(diagnoseMistake(problem, unfinished.answer)?.diagnosis, label).toMatch(
          /unevaluated expression/,
        );
        const canonicals = [problem.answer, ...problem.acceptableAnswers];
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expectCleanMath(mistake.diagnosis);
          expect(
            checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
            `${label} ${mistake.id}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of canonicals) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
            ).toBe(false);
          }
        }
        const twin = generateFreshTwin(problem, 53000 + seed * 19 + spec.level);
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(problem.patternId);
      }
    }
    expect([...seen].sort()).toEqual([
      "circles:circle-diameter",
      "distance-midpoint:coordinate-distance",
      "distance-midpoint:horizontal-distance",
      "right-triangle-trig:trig-cosine-side",
      "right-triangle-trig:trig-thirty-sixty-hypotenuse",
      "stats-probability:stats-mean-four",
      "stats-probability:stats-mean-three",
      "surface-area-volume:cube-volume",
      "surface-area-volume:prism-missing-height",
      "surface-area-volume:prism-surface-area",
      "surface-area-volume:prism-volume",
    ]);
  }, 20_000);

  it("keeps non-spoiling mentor diagnoses free of the canonical answer", () => {
    const specs = [
      { nodeId: "linear-inequalities", level: 1 as const, patternId: "inequality-positive" },
      { nodeId: "angles-triangles", level: 1 as const, patternId: "angle-complement" },
      { nodeId: "angles-triangles", level: 2 as const, patternId: "triangle-third-angle" },
      { nodeId: "angles-triangles", level: 3 as const, patternId: "triangle-exterior-angle" },
      { nodeId: "perimeter-area", level: 1 as const, patternId: "square-perimeter" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "rectangle-area" },
      { nodeId: "perimeter-area", level: 2 as const, patternId: "triangle-area" },
      { nodeId: "perimeter-area", level: 3 as const, patternId: "rectangle-missing-width" },
      { nodeId: "pythagorean-theorem", level: 1 as const, patternId: "pythagorean-hypotenuse-friendly" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-hypotenuse" },
      { nodeId: "pythagorean-theorem", level: 2 as const, patternId: "pythagorean-leg" },
      { nodeId: "pythagorean-theorem", level: 3 as const, patternId: "pythagorean-missing-leg" },
      { nodeId: "parallel-transversals", level: 1 as const, patternId: "transversal-corresponding-easy" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-corresponding" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-alternate" },
      { nodeId: "parallel-transversals", level: 2 as const, patternId: "transversal-consecutive" },
      { nodeId: "parallel-transversals", level: 3 as const, patternId: "transversal-consecutive-interior" },
      { nodeId: "similar-triangles", level: 1 as const, patternId: "similar-double-height" },
      { nodeId: "similar-triangles", level: 2 as const, patternId: "similar-missing-side" },
      { nodeId: "similar-triangles", level: 3 as const, patternId: "similar-smaller-height" },
      { nodeId: "circles", level: 1 as const, patternId: "circle-diameter" },
      { nodeId: "stats-probability", level: 1 as const, patternId: "stats-mean-three" },
      { nodeId: "stats-probability", level: 2 as const, patternId: "stats-mean-four" },
      { nodeId: "distance-midpoint", level: 1 as const, patternId: "horizontal-distance" },
      { nodeId: "distance-midpoint", level: 2 as const, patternId: "coordinate-distance" },
      { nodeId: "surface-area-volume", level: 1 as const, patternId: "cube-volume" },
      { nodeId: "surface-area-volume", level: 2 as const, patternId: "prism-volume" },
      { nodeId: "surface-area-volume", level: 2 as const, patternId: "prism-surface-area" },
      { nodeId: "surface-area-volume", level: 3 as const, patternId: "prism-missing-height" },
      { nodeId: "right-triangle-trig", level: 2 as const, patternId: "trig-thirty-sixty-hypotenuse" },
      { nodeId: "right-triangle-trig", level: 3 as const, patternId: "trig-cosine-side" },
      { nodeId: "derivatives-power-chain", level: 3 as const, patternId: "product-rule-point" },
      { nodeId: "derivatives-power-chain", level: 3 as const, patternId: "quotient-rule-point" },
      { nodeId: "definite-integrals", level: 3 as const, patternId: "u-sub-linear" },
      { nodeId: "derivatives-power-chain", level: 2 as const, patternId: "difference-quotient" },
      { nodeId: "sequences-series", level: 1 as const, patternId: "arithmetic-next" },
      { nodeId: "sequences-series", level: 3 as const, patternId: "geometric-sum" },
      { nodeId: "sequences-series", level: 2 as const, patternId: "arithmetic-term" },
      { nodeId: "sequences-series", level: 2 as const, patternId: "geometric-term" },
      { nodeId: "sequences-series", level: 2 as const, patternId: "arithmetic-sum" },
      { nodeId: "scientific-notation", level: 1 as const, patternId: "sci-notation-whole-power" },
      { nodeId: "scientific-notation", level: 2 as const, patternId: "sci-notation-expand" },
      { nodeId: "scientific-notation", level: 3 as const, patternId: "sci-notation-decimal-power" },
      { nodeId: "algebra-expressions", level: 1 as const, patternId: "eval-sum" },
      { nodeId: "algebra-expressions", level: 2 as const, patternId: "eval-add" },
      { nodeId: "algebra-expressions", level: 2 as const, patternId: "eval-subtract" },
      { nodeId: "algebra-expressions", level: 3 as const, patternId: "eval-square-term" },
      { nodeId: "derivative-applications", level: 1 as const, patternId: "vertex-x" },
      { nodeId: "derivative-applications", level: 2 as const, patternId: "vertex-x" },
      { nodeId: "derivative-applications", level: 2 as const, patternId: "vertex-max-value" },
      { nodeId: "derivative-applications", level: 3 as const, patternId: "vertex-max-value" },
      { nodeId: "derivative-applications", level: 2 as const, patternId: "interval-extremum" },
      { nodeId: "factors-multiples", level: 1 as const, patternId: "factors-gcf-easy" },
      { nodeId: "factors-multiples", level: 2 as const, patternId: "factors-gcf" },
      { nodeId: "factors-multiples", level: 2 as const, patternId: "factors-lcm" },
      { nodeId: "factors-multiples", level: 3 as const, patternId: "factors-lcm-three" },
      { nodeId: "integers-negatives", level: 1 as const, patternId: "number-line-move-right-small" },
      { nodeId: "integers-negatives", level: 2 as const, patternId: "number-line-move-right" },
      { nodeId: "integers-negatives", level: 3 as const, patternId: "number-line-cross-zero-left" },
      { nodeId: "ratios-rates", level: 1 as const, patternId: "unit-rate-speed" },
      { nodeId: "ratios-rates", level: 2 as const, patternId: "unit-rate-hourly" },
      { nodeId: "ratios-rates", level: 3 as const, patternId: "unit-rate-scale" },
      { nodeId: "proportions", level: 1 as const, patternId: "proportion-double" },
      { nodeId: "proportions", level: 2 as const, patternId: "solve-proportion-scale" },
      { nodeId: "proportions", level: 3 as const, patternId: "proportion-unknown-denominator" },
      { nodeId: "one-step-equations", level: 1 as const, patternId: "one-step-subtract" },
      { nodeId: "one-step-equations", level: 2 as const, patternId: "one-step-add" },
      { nodeId: "one-step-equations", level: 2 as const, patternId: "one-step-multiply" },
      { nodeId: "one-step-equations", level: 3 as const, patternId: "one-step-divide" },
      { nodeId: "two-step-equations", level: 1 as const, patternId: "two-step-add" },
      { nodeId: "two-step-equations", level: 2 as const, patternId: "two-step-add" },
      { nodeId: "two-step-equations", level: 2 as const, patternId: "two-step-subtract" },
      { nodeId: "two-step-equations", level: 3 as const, patternId: "two-step-negative-coeff" },
      { nodeId: "multi-step-equations", level: 1 as const, patternId: "multi-step-both-sides" },
      { nodeId: "multi-step-equations", level: 2 as const, patternId: "multi-step-both-sides" },
      { nodeId: "multi-step-equations", level: 3 as const, patternId: "multi-step-distribute" },
      { nodeId: "quadratic-formula", level: 1 as const, patternId: "quadratic-discriminant" },
      { nodeId: "quadratic-formula", level: 2 as const, patternId: "quadratic-discriminant" },
      { nodeId: "quadratic-formula", level: 2 as const, patternId: "quadratic-larger-root" },
      { nodeId: "quadratic-formula", level: 3 as const, patternId: "quadratic-larger-root" },
      { nodeId: "quadratic-formula", level: 2 as const, patternId: "quadratic-product" },
      { nodeId: "matrix-operations", level: 1 as const, patternId: "matrix-add-11" },
      { nodeId: "matrix-operations", level: 2 as const, patternId: "matrix-product-entry" },
      { nodeId: "matrix-operations", level: 2 as const, patternId: "matrix-add-entry" },
      { nodeId: "matrix-operations", level: 3 as const, patternId: "matrix-product-trace" },
      { nodeId: "fraction-meaning", level: 1 as const, patternId: "simplify-fraction-easy" },
      { nodeId: "fraction-meaning", level: 2 as const, patternId: "simplify-fraction" },
      { nodeId: "fraction-meaning", level: 3 as const, patternId: "equivalent-numerator" },
      { nodeId: "fraction-meaning", level: 2 as const, patternId: "equivalent-numerator" },
      { nodeId: "fraction-add-sub", level: 1 as const, patternId: "fraction-add-same" },
      { nodeId: "fraction-add-sub", level: 2 as const, patternId: "fraction-add-unlike" },
      { nodeId: "fraction-add-sub", level: 3 as const, patternId: "fraction-sub-unlike" },
      { nodeId: "fraction-mul-div", level: 1 as const, patternId: "fraction-multiply-unit" },
      { nodeId: "fraction-mul-div", level: 2 as const, patternId: "fraction-multiply" },
      { nodeId: "fraction-mul-div", level: 2 as const, patternId: "fraction-divide" },
      { nodeId: "fraction-mul-div", level: 3 as const, patternId: "fraction-divide-reciprocal" },
      { nodeId: "fractions-decimals-conv", level: 1 as const, patternId: "fraction-to-decimal-easy" },
      { nodeId: "fractions-decimals-conv", level: 2 as const, patternId: "fraction-to-decimal" },
      { nodeId: "fractions-decimals-conv", level: 2 as const, patternId: "decimal-to-fraction" },
      { nodeId: "fractions-decimals-conv", level: 3 as const, patternId: "decimal-to-fraction-hundredths" },
      { nodeId: "place-value", level: 1 as const, patternId: "place-value-hundreds" },
      { nodeId: "place-value", level: 2 as const, patternId: "place-value-hundreds" },
      { nodeId: "place-value", level: 1 as const, patternId: "place-value-tens" },
      { nodeId: "place-value", level: 2 as const, patternId: "place-value-thousands" },
      { nodeId: "place-value", level: 3 as const, patternId: "place-value-ten-thousands" },
      { nodeId: "place-value", level: 3 as const, patternId: "place-value-hundred-thousands" },
      { nodeId: "place-value", level: 2 as const, patternId: "place-value-expanded" },
      { nodeId: "word-problem-modeling", level: 1 as const, patternId: "rate-times-time" },
      { nodeId: "word-problem-modeling", level: 2 as const, patternId: "constant-rate-scaling" },
      { nodeId: "word-problem-modeling", level: 3 as const, patternId: "linear-cost-model" },
    ];
    for (const spec of specs) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        const slips = problem.mistakePatterns ?? [];
        expect(slips.length, label).toBeGreaterThan(0);
        const canonicals = [problem.answer, ...problem.acceptableAnswers];
        for (const mistake of slips) {
          if (
            spec.nodeId === "place-value" ||
            spec.nodeId === "word-problem-modeling" ||
            spec.patternId === "difference-quotient" ||
            spec.nodeId === "fraction-meaning" ||
            spec.nodeId === "fraction-add-sub" ||
            spec.nodeId === "fraction-mul-div" ||
            spec.nodeId === "fractions-decimals-conv" ||
            spec.nodeId === "algebra-expressions" ||
            spec.nodeId === "derivative-applications" ||
            spec.nodeId === "factors-multiples" ||
            spec.nodeId === "integers-negatives" ||
            spec.nodeId === "ratios-rates" ||
            spec.nodeId === "proportions" ||
            spec.nodeId === "one-step-equations" ||
            spec.nodeId === "two-step-equations" ||
            spec.nodeId === "multi-step-equations" ||
            spec.nodeId === "perimeter-area" ||
            spec.nodeId === "angles-triangles" ||
            spec.nodeId === "pythagorean-theorem" ||
            spec.nodeId === "parallel-transversals" ||
            spec.nodeId === "similar-triangles" ||
            spec.nodeId === "circles" ||
            spec.nodeId === "stats-probability" ||
            spec.nodeId === "distance-midpoint" ||
            spec.nodeId === "surface-area-volume" ||
            spec.nodeId === "right-triangle-trig" ||
            spec.nodeId === "scientific-notation" ||
            spec.nodeId === "sequences-series" ||
            spec.nodeId === "quadratic-formula" ||
            spec.nodeId === "matrix-operations"
          ) {
            expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          }
          if (spec.nodeId === "place-value" || spec.nodeId === "word-problem-modeling") {
            expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          }
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          expect(
            checkMathAnswer(
              mistake.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${label} ${mistake.id} ${mistake.answer} ~ ${problem.answer}`,
          ).toBe(false);
          for (const canonical of canonicals) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
            ).toBe(false);
          }
        }
      }
    }

    const digitOnePatterns = [
      { level: 1 as const, patternId: "place-value-hundreds" },
      { level: 2 as const, patternId: "place-value-hundreds" },
      { level: 1 as const, patternId: "place-value-tens" },
      { level: 2 as const, patternId: "place-value-thousands" },
      { level: 3 as const, patternId: "place-value-ten-thousands" },
      { level: 3 as const, patternId: "place-value-hundred-thousands" },
    ];
    for (const spec of digitOnePatterns) {
      let found = false;
      for (let seed = 1; seed <= 80 && !found; seed += 1) {
        const problem = generateProblem("place-value", seed, spec.level, spec.patternId);
        if (!/digit \$1\$/.test(problem.prompt)) continue;
        found = true;
        const label = `${spec.patternId} digit 1`;
        for (const mistake of problem.mistakePatterns ?? []) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
      expect(found, `${spec.patternId} digit 1`).toBe(true);
    }
  }, 20_000);

  it("requires an evaluated integer on scientific notation and sequences and keeps the operation slips", () => {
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
    const seen = new Set<string>();
    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        seen.add(spec.patternId);
        expect(problem.patternId, label).toBe(spec.patternId);
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
        expect(describeExpectedFormat(problem), label).not.toMatch(/\d/);
        const ans = problem.answer;
        const comma = Number(ans).toLocaleString("en-US");
        const accepted = [ans, `(${ans})`, `x = ${ans}`, ...problem.acceptableAnswers];
        if (comma !== ans) accepted.push(comma);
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
        expect(unfinished.diagnosis, label).toMatch(/unevaluated expression/);
        expect(unfinished.diagnosis, label).not.toMatch(/\d/);
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers),
          `${label} ${unfinished.answer}`,
        ).toBe(true);
        expect(
          checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${unfinished.answer}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
          "expression-left-unevaluated",
        );
        const siblings = slips.filter((item) => item.id !== "expression-left-unevaluated");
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
        const canonicals = [ans, ...problem.acceptableAnswers];
        if (comma !== ans) canonicals.push(comma);
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expectCleanMath(mistake.diagnosis);
          if (spec.nodeId === "scientific-notation" || mistake.id === "expression-left-unevaluated") {
            expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          }
          for (const canonical of canonicals) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
            ).toBe(false);
          }
        }
        const twin = generateFreshTwin(problem, 61000 + seed * 13 + (spec.level ?? 0));
        expect(twin.formatConstraint, label).toBe("evaluated-integer");
        expect(twin.patternId, label).toBe(spec.patternId);
      }
    }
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

  it("requires an evaluated integer on quadratics and matrices and keeps the operation slips", () => {
    const integerSlip =
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.";
    const plainSlip =
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one plain integer.";
    const multipliedTopRight =
      "Addition does not multiply entries. Add the matching top-right entries from the two matrices instead.";
    const multipliedTopLeft =
      "Addition does not multiply entries. Add the matching top-left entries from the two matrices instead.";
    const oneMoreThanSum =
      "That is one more than the sum of the matching top-left entries. Add only the two entries in that position.";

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

    function siblingDiagnosis(problem: GeneratedProblem, id: string): string {
      if (id === "matrix-multiplied-instead" && problem.patternId === "matrix-add-11") {
        const [left, right] = parseMatrices(problem.prompt);
        return left[0] * right[0] === left[0] + right[0] ? oneMoreThanSum : multipliedTopLeft;
      }
      const fixed: Record<string, string> = {
        "discriminant-sign":
          "The discriminant subtracts $4ac$. Adding $4ac$ to $b^2$ counts the roots incorrectly.",
        "quadratic-smaller-root":
          "That is the smaller root. The larger solution is the one farther to the right on the number line.",
        "quadratic-sum-for-product":
          "That sum is $-b$, the sum of the roots. The product of the roots is the constant term.",
        "matrix-single-product":
          "A matrix product entry is a dot product of two numbers from the row with two numbers from the column. One product leaves out the second pair.",
        "matrix-entry-off-by-one":
          "An extra unit was added onto the row-column dot product. The entry is just the sum of the two paired products.",
        "matrix-multiplied-instead": multipliedTopRight,
        "matrix-added-an-extra-one":
          "An extra unit was added onto the sum of the matching top-right entries. Matrix addition combines only those two entries.",
        "matrix-trace-one-diagonal":
          "That is only the top-left diagonal entry of the product. The trace also adds the bottom-right diagonal entry.",
        "matrix-trace-off-by-one":
          "An extra unit was added onto the sum of the diagonal entries. The trace is just the top-left plus bottom-right diagonal entries.",
      };
      const text = fixed[id];
      if (!text) throw new Error(`No diagnosis locked for ${id}`);
      return text;
    }

    function assertDiagnosis(problem: GeneratedProblem, label: string, twinSeed: number) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
      expect(describeExpectedFormat(problem), label).not.toMatch(/\d/);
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
      const plain =
        problem.patternId === "matrix-add-11" || problem.patternId === "matrix-product-trace";
      expect(unfinished.diagnosis, label).toBe(plain ? plainSlip : integerSlip);
      expect(unfinished.diagnosis.length, label).toBeGreaterThan(40);
      expect(unfinished.diagnosis, label).not.toMatch(/\d/);
      expectCleanMath(unfinished.diagnosis);
      expect(checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers), label).toBe(true);
      expect(
        checkMathAnswer(unfinished.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
        label,
      ).toBe(false);
      expect(diagnoseMistake(problem, unfinished.answer)?.patternId, label).toBe(
        "expression-left-unevaluated",
      );
      const has = (id: string) => slips.some((item) => item.id === id);
      if (problem.patternId === "quadratic-discriminant") {
        expect(has("discriminant-sign"), label).toBe(parseQuadratic(problem.prompt).c !== 0);
      } else if (problem.patternId === "quadratic-larger-root") {
        expect(has("quadratic-smaller-root"), label).toBe(!unfinished.answer.includes("sqrt(0)"));
      } else if (problem.patternId === "quadratic-product") {
        const match = unfinished.answer.match(/^\((-?\d+)\)\*\((-?\d+)\)$/);
        expect(match, label).toBeTruthy();
        const p = Number(match?.[1]);
        const q = Number(match?.[2]);
        expect(has("quadratic-sum-for-product"), label).toBe(p + q !== p * q);
      } else if (problem.patternId === "matrix-product-entry") {
        const parts = unfinished.answer.match(/^(-?\d+)\*(-?\d+)\+(-?\d+)\*(-?\d+)$/);
        expect(parts, label).toBeTruthy();
        expect(has("matrix-single-product"), label).toBe(
          Number(parts?.[3]) * Number(parts?.[4]) !== 0,
        );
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
      const canonicals = [ans, ...problem.acceptableAnswers];
      for (const mistake of slips) {
        expect(mistake.diagnosis, `${label} ${mistake.id}`).toBe(
          mistake.id === "expression-left-unevaluated"
            ? plain
              ? plainSlip
              : integerSlip
            : siblingDiagnosis(problem, mistake.id),
        );
        expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
        expectCleanMath(mistake.diagnosis);
        if (problem.nodeId === "matrix-operations" || mistake.id === "expression-left-unevaluated") {
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
        }
        expect(
          checkMathAnswer(mistake.answer, ans, problem.acceptableAnswers, problem.formatConstraint),
          `${label} ${mistake.id}`,
        ).toBe(false);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
        for (const canonical of canonicals) {
          expect(
            mentorTextReveals(mistake.diagnosis, canonical),
            `${label} ${mistake.id} reveals ${canonical} in ${mistake.diagnosis}`,
          ).toBe(false);
        }
      }
      const twin = generateFreshTwin(problem, twinSeed);
      expect(twin.formatConstraint, label).toBe("evaluated-integer");
      expect(twin.patternId, label).toBe(problem.patternId);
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
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level ?? "omitted"} seed ${seed}`;
        seen.add(`${spec.nodeId}:${spec.patternId}`);
        expect(problem.patternId, label).toBe(spec.patternId);
        assertDiagnosis(problem, label, 55000 + seed * 23 + (spec.level ?? 4));
      }
    }

    const zeroConstant = hunt("quadratic-formula", 2, "quadratic-discriminant", (problem) =>
      (problem.mistakePatterns?.[0]?.answer ?? "").includes("-4*(0)"),
    );
    assertDiagnosis(zeroConstant, "quadratic c = 0", 56001);
    expect(zeroConstant.mistakePatterns?.some((item) => item.id === "discriminant-sign")).toBe(false);

    const equalRoots = hunt("quadratic-formula", 2, "quadratic-larger-root", (problem) =>
      (problem.mistakePatterns?.[0]?.answer ?? "").includes("sqrt(0)"),
    );
    assertDiagnosis(equalRoots, "quadratic p = q", 56002);
    expect(equalRoots.mistakePatterns?.some((item) => item.id === "quadratic-smaller-root")).toBe(
      false,
    );

    const zeroSecond = hunt("matrix-operations", 2, "matrix-product-entry", (problem) => {
      if (!problem.prompt.includes("(1,1)")) return false;
      return /\+0\*\d+$|\+\d+\*0$/.test(problem.mistakePatterns?.[0]?.answer ?? "");
    });
    assertDiagnosis(zeroSecond, "matrix b * g = 0", 56003);
    expect(zeroSecond.mistakePatterns?.some((item) => item.id === "matrix-single-product")).toBe(
      false,
    );

    const sameProduct = hunt("matrix-operations", 2, "matrix-add-entry", (problem) => {
      const match = problem.mistakePatterns?.[0]?.answer.match(/^(-?\d+)\+(-?\d+)$/);
      if (!match) return false;
      const left = Number(match[1]);
      const right = Number(match[2]);
      return left * right === left + right;
    });
    assertDiagnosis(sameProduct, "matrix b * f = b + f", 56004);
    expect(sameProduct.mistakePatterns?.some((item) => item.id === "matrix-multiplied-instead")).toBe(
      false,
    );

    expect([...seen].sort()).toEqual([
      "matrix-operations:matrix-add-11",
      "matrix-operations:matrix-add-entry",
      "matrix-operations:matrix-product-entry",
      "matrix-operations:matrix-product-trace",
      "quadratic-formula:quadratic-discriminant",
      "quadratic-formula:quadratic-larger-root",
      "quadratic-formula:quadratic-product",
    ]);
  }, 20_000);

  it("diagnoses an unreduced fraction without naming the simplified value", () => {
    const nodes = [
      "fraction-meaning",
      "fraction-add-sub",
      "fraction-mul-div",
      "fractions-decimals-conv",
    ] as const;
    const levels = [1, 2, 3, undefined] as const;
    let integerHits = 0;
    let mixedHits = 0;
    for (const nodeId of nodes) {
      for (const level of levels) {
        for (let seed = 1; seed <= 24; seed += 1) {
          const problem = generateProblem(nodeId, seed, level);
          if (problem.formatConstraint !== "simplified-fraction") continue;
          const label = `${nodeId} d${level ?? "omitted"} seed ${seed} ${problem.patternId}`;
          const slip = problem.mistakePatterns?.find((item) => item.id === "fraction-left-unreduced");
          expect(slip, label).toBeTruthy();
          expect(slip?.diagnosis.length ?? 0, label).toBeGreaterThan(40);
          expectCleanMath(slip?.diagnosis ?? "");
          expect(slip?.diagnosis ?? "", label).toMatch(/lowest terms/i);
          expect(slip?.diagnosis ?? "", label).not.toMatch(/\d/);
          expect(diagnoseMistake(problem, slip?.answer ?? "")?.patternId, label).toBe(
            "fraction-left-unreduced",
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(slip?.diagnosis ?? "", canonical),
              `${label} reveals ${canonical}`,
            ).toBe(false);
          }
          if (!problem.answer.includes("/")) {
            integerHits += 1;
            const n = Number(problem.answer);
            for (const attempt of [`${n * 2}/2`, `${n}/1`]) {
              expect(
                checkMathAnswer(attempt, problem.answer, problem.acceptableAnswers),
                `${label} ${attempt}`,
              ).toBe(true);
              expect(
                checkMathAnswer(
                  attempt,
                  problem.answer,
                  problem.acceptableAnswers,
                  problem.formatConstraint,
                ),
                `${label} ${attempt}`,
              ).toBe(false);
              expect(diagnoseMistake(problem, attempt)?.patternId, `${label} ${attempt}`).toBe(
                "fraction-left-unreduced",
              );
            }
          } else {
            const [num, den] = problem.answer.split("/").map(Number);
            const whole = Math.floor(num / den);
            const rem = num % den;
            if (whole > 0 && rem > 0) {
              mixedHits += 1;
              const mixed = `${whole} ${rem}/${den}`;
              expect(
                checkMathAnswer(mixed, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
                `${label} ${mixed}`,
              ).toBe(true);
              expect(diagnoseMistake(problem, mixed), `${label} ${mixed}`).toBeNull();
            }
          }
        }
      }
    }
    expect(integerHits).toBeGreaterThan(0);
    expect(mixedHits).toBeGreaterThan(0);

    for (const spec of [
      { level: 3 as const },
      { level: 2 as const, patternId: "equivalent-numerator" },
    ]) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const problem = generateProblem("fraction-meaning", seed, spec.level, spec.patternId);
        const label = `equivalent-numerator d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe("equivalent-numerator");
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const missing = problem.prompt.match(/\\frac\{\?\}\{(\d+)\} = \\frac\{(\d+)\}\{(\d+)\}/);
        expect(missing, problem.prompt).toBeTruthy();
        const expression = `${Number(missing?.[2])}*${Number(missing?.[1]) / Number(missing?.[3])}`;
        expect(
          checkMathAnswer(expression, problem.answer, problem.acceptableAnswers, problem.formatConstraint),
          label,
        ).toBe(false);
        expect(diagnoseMistake(problem, expression)?.patternId, label).toBe("expression-left-unevaluated");
        const note = diagnoseMistake(problem, expression)?.diagnosis ?? "";
        expect(note.length, label).toBeGreaterThan(40);
        expectCleanMath(note);
        for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
          expect(mentorTextReveals(note, canonical), `${label} reveals ${canonical}`).toBe(false);
        }
      }
    }
  }, 20_000);

  it("requires an evaluated integer on place value and word-problem rates and keeps the slips", () => {
    function expectDigitValue(problem: GeneratedProblem, label: string) {
      const ans = problem.answer;
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      expect(describeExpectedFormat(problem), label).toBe("Format: evaluated number");
      const parsed = problem.prompt.match(/digit \$(\d)\$ in \$([\d,]+)\$/);
      expect(parsed, problem.prompt).toBeTruthy();
      const digit = parsed?.[1] ?? "";
      const num = (parsed?.[2] ?? "").replace(/,/g, "");
      const place = 10 ** (num.length - 1 - num.indexOf(digit));
      const expression = `${digit}*${place}`;
      const slips = problem.mistakePatterns ?? [];
      expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
      expect(slips[0]?.answer, label).toBe(expression);
      expect(slips.some((item) => item.id === "read-face-value"), label).toBe(true);
      expect(
        slips.some(
          (item) =>
            item.id === "wrong-place-column" ||
            item.id === "hundreds-as-tens" ||
            item.id === "thousands-as-hundreds",
        ),
        label,
      ).toBe(true);
      const comma = Number(ans).toLocaleString("en-US");
      const accepted = [ans, `x = ${ans}`, ...problem.acceptableAnswers];
      if (place >= 1000) {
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
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, `${label} ${unfinished}`).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).toMatch(/unevaluated expression/);
        expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).not.toMatch(/\d/);
        expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).not.toContain(ans);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const mistake of slips) {
        expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
        expectCleanMath(mistake.diagnosis);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
        for (const canonical of [ans, ...problem.acceptableAnswers, comma]) {
          expect(
            mentorTextReveals(mistake.diagnosis, canonical),
            `${label} ${mistake.id} reveals ${canonical}`,
          ).toBe(false);
        }
      }
    }

    const placeSpecs = [
      { patternId: "place-value-hundreds", level: 1 as const },
      { patternId: "place-value-hundreds", level: 2 as const },
      { patternId: "place-value-tens", level: 1 as const },
      { patternId: "place-value-thousands", level: 2 as const },
      { patternId: "place-value-ten-thousands", level: 3 as const },
      { patternId: "place-value-hundred-thousands", level: 3 as const },
    ];
    for (const spec of placeSpecs) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const problem = generateProblem("place-value", seed, spec.level, spec.patternId);
        const label = `${spec.patternId} d${spec.level} seed ${seed}`;
        expect(problem.patternId, label).toBe(spec.patternId);
        expectDigitValue(problem, label);
      }
      let digitOne: GeneratedProblem | null = null;
      for (let seed = 1; seed <= 80; seed += 1) {
        const problem = generateProblem("place-value", seed, spec.level, spec.patternId);
        if (/digit \$1\$/.test(problem.prompt)) {
          digitOne = problem;
          break;
        }
      }
      expect(digitOne, `${spec.patternId} digit 1`).toBeTruthy();
      expectDigitValue(digitOne!, `${spec.patternId} digit 1`);
    }

    for (let seed = 1; seed <= 4; seed += 1) {
      const drive = generateProblem("word-problem-modeling", seed, 1, "rate-times-time");
      const label = `rate-times-time seed ${seed}`;
      expect(drive.patternId, label).toBe("rate-times-time");
      expect(drive.formatConstraint, label).toBe("evaluated-integer");
      const parts = drive.prompt.match(/\$(\d+)\$ miles per hour[\s\S]*\$(\d+)\$ hours/);
      expect(parts, drive.prompt).toBeTruthy();
      const expression = `${parts?.[1]}*${parts?.[2]}`;
      expect(drive.mistakePatterns?.[0]?.answer, label).toBe(expression);
      expect(diagnoseMistake(drive, expression)?.patternId, label).toBe("expression-left-unevaluated");
      expect(diagnoseMistake(drive, expression)?.diagnosis ?? "", label).not.toMatch(/\d/);
      expect(diagnoseMistake(drive, expression)?.diagnosis ?? "", label).not.toContain(drive.answer);
      const added = drive.mistakePatterns?.find((item) => item.id === "added-rate-and-time");
      expect(added?.diagnosis.length ?? 0, label).toBeGreaterThan(40);
      expect(added?.diagnosis ?? "", label).not.toMatch(/\d/);
      expect(diagnoseMistake(drive, added?.answer ?? "")?.patternId, label).toBe("added-rate-and-time");
      for (const attempt of [drive.answer, `x = ${drive.answer}`, `${drive.answer}+0`, `${drive.answer}/1`]) {
        const unfinished = attempt.includes("+") || attempt.includes("/");
        expect(
          checkMathAnswer(attempt, drive.answer, drive.acceptableAnswers, drive.formatConstraint),
          `${label} ${attempt}`,
        ).toBe(!unfinished);
      }

      const scale = generateProblem("word-problem-modeling", seed, 2, "constant-rate-scaling");
      const scaleLabel = `constant-rate-scaling seed ${seed}`;
      expect(scale.patternId, scaleLabel).toBe("constant-rate-scaling");
      expect(scale.formatConstraint, scaleLabel).toBe("evaluated-integer");
      const hours = scale.prompt.match(/\$(\d+)\$ miles in \$(\d+)\$ hours[\s\S]*\$(\d+)\$ hours/);
      expect(hours, scale.prompt).toBeTruthy();
      const scaled = `${hours?.[1]}/${hours?.[2]}*${hours?.[3]}`;
      expect(scale.mistakePatterns?.[0]?.answer, scaleLabel).toBe(scaled);
      expect(diagnoseMistake(scale, scaled)?.patternId, scaleLabel).toBe("expression-left-unevaluated");
      expect(diagnoseMistake(scale, scaled)?.diagnosis ?? "", scaleLabel).not.toMatch(/\d/);
      expect(diagnoseMistake(scale, `${scale.answer}+0`)?.patternId, scaleLabel).toBe(
        "expression-left-unevaluated",
      );
      expect(diagnoseMistake(scale, `${scale.answer}/1`)?.patternId, scaleLabel).toBe(
        "expression-left-unevaluated",
      );
      for (const mistake of scale.mistakePatterns ?? []) {
        expect(mistake.diagnosis.length, `${scaleLabel} ${mistake.id}`).toBeGreaterThan(40);
        expect(mistake.diagnosis, `${scaleLabel} ${mistake.id}`).not.toMatch(/\d/);
        expectCleanMath(mistake.diagnosis);
        for (const canonical of [scale.answer, ...scale.acceptableAnswers]) {
          expect(
            mentorTextReveals(mistake.diagnosis, canonical),
            `${scaleLabel} ${mistake.id} reveals ${canonical}`,
          ).toBe(false);
        }
      }

      const cost = generateProblem("word-problem-modeling", seed, 3, "linear-cost-model");
      const costLabel = `linear-cost-model seed ${seed}`;
      expect(cost.patternId, costLabel).toBe("linear-cost-model");
      expect(cost.formatConstraint, costLabel).toBeUndefined();
      const swapped = cost.mistakePatterns?.find((item) => item.id === "swapped-flat-and-rate");
      expect(swapped?.diagnosis.length ?? 0, costLabel).toBeGreaterThan(40);
      expect(swapped?.diagnosis ?? "", costLabel).not.toMatch(/\d/);
      expect(swapped?.diagnosis ?? "", costLabel).toContain("$x$");
      expectCleanMath(swapped?.diagnosis ?? "");
      expect(diagnoseMistake(cost, swapped?.answer ?? "")?.patternId, costLabel).toBe(
        "swapped-flat-and-rate",
      );
      for (const canonical of [cost.answer, ...cost.acceptableAnswers]) {
        expect(
          mentorTextReveals(swapped?.diagnosis ?? "", canonical),
          `${costLabel} reveals ${canonical}`,
        ).toBe(false);
      }
    }
  }, 20_000);

  it("diagnoses unevaluated expressions and digit-free slips on slope, systems, line reading, and inverse evaluation", () => {
    function assertIntegerBuilder(problem: GeneratedProblem, expectedExpression: string, label: string) {
      expect(problem.formatConstraint, label).toBe("evaluated-integer");
      const slips = problem.mistakePatterns ?? [];
      expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
      expect(slips[0]?.answer, label).toBe(expectedExpression);
      for (const unfinished of [expectedExpression, `${problem.answer}+0`, `${problem.answer}/1`]) {
        const noted = diagnoseMistake(problem, unfinished);
        expect(noted?.patternId, `${label} ${unfinished}`).toBe("expression-left-unevaluated");
        expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).toMatch(/unevaluated expression/);
        expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).not.toMatch(/\d/);
        expectCleanMath(noted?.diagnosis ?? "");
      }
      for (const mistake of slips) {
        expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
        expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
        expectCleanMath(mistake.diagnosis);
        expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
          mistake.id,
        );
        for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
          expect(
            mentorTextReveals(mistake.diagnosis, canonical),
            `${label} ${mistake.id} reveals ${canonical}`,
          ).toBe(false);
        }
      }
    }

    for (let seed = 1; seed <= 6; seed += 1) {
      const slopeWarm = generateProblem("slope-intercept", seed, 1, "slope-unit-run");
      const sw = slopeWarm.prompt.match(/\(0, (\d+)\)\$ and \$\(1, (\d+)\)/);
      assertIntegerBuilder(slopeWarm, `${sw?.[2]}-${sw?.[1]}`, `slope-unit-run seed ${seed}`);

      const slopeCore = generateProblem("slope-intercept", seed, 2, "slope-two-points");
      const sc = slopeCore.prompt.match(/\((\d+), (\d+)\)\$ and \$\((\d+), (\d+)\)/);
      const rise = Number(sc?.[4]) - Number(sc?.[2]);
      const run = Number(sc?.[3]) - Number(sc?.[1]);
      assertIntegerBuilder(slopeCore, `${rise}/${run}`, `slope-two-points seed ${seed}`);
      const swapped = slopeCore.mistakePatterns?.find((item) => item.id === "swapped-rise-run");
      expect(swapped?.diagnosis ?? "", `swapped-rise-run seed ${seed}`).toMatch(/rise/i);
      expect(swapped?.diagnosis ?? "", `swapped-rise-run seed ${seed}`).toMatch(/run/i);

      const sysWarm = generateProblem("linear-systems", seed, 1, "system-given-y");
      const sy = sysWarm.prompt.match(/y = (\d+)\$ and \$x \+ y = (\d+)/);
      assertIntegerBuilder(sysWarm, `${sy?.[2]}-${sy?.[1]}`, `system-given-y seed ${seed}`);

      const sysCore = generateProblem("linear-systems", seed, 2, "system-add");
      const sa = sysCore.prompt.match(/x \+ y = (-?\d+)\$ and \$x - y = (-?\d+)/);
      assertIntegerBuilder(sysCore, `(${sa?.[1]}+(${sa?.[2]}))/2`, `system-add seed ${seed}`);

      const graphCoreY = generateProblem("graphing-lines", seed, 2, "graph-read-y");
      const gc = graphCoreY.prompt.match(/\(0, (\d+)\)\$ and \$\(2, (\d+)\)/);
      const gb = Number(gc?.[1]);
      const gm = (Number(gc?.[2]) - gb) / 2;
      assertIntegerBuilder(graphCoreY, `${gb}+${gm}`, `graph-read-y core seed ${seed}`);

      const graphHardY = generateProblem("graphing-lines", seed, 3, "graph-read-y");
      const gh = graphHardY.prompt.match(/\(0, (\d+)\)\$ and \$\(2, (\d+)\)/);
      const hb = Number(gh?.[1]);
      const hm = (Number(gh?.[2]) - hb) / 2;
      assertIntegerBuilder(graphHardY, `${hb}+3*(${hm})`, `graph-read-y mastery seed ${seed}`);

      const invCore = generateProblem("function-composition-inverses", seed, 2, "inverse-evaluate");
      const inv = invCore.prompt.match(/f\(x\) = (\d+)x \+ (\d+)\$.*f\^\{-1\}\((\d+)\)/);
      assertIntegerBuilder(
        invCore,
        `(${inv?.[3]}-${inv?.[2]})/${inv?.[1]}`,
        `inverse-evaluate seed ${seed}`,
      );
    }
  }, 20_000);

  it("diagnoses unevaluated expressions and digit-free slips on radicals, vectors, determinants, and eigenvalues", () => {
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
      for (let seed = 1; seed <= 6; seed += 1) {
        const problem = generateProblem(spec.nodeId, seed, spec.level, spec.patternId);
        const label = `${spec.nodeId}:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const unfinished of [slips[0]?.answer ?? "", `${problem.answer}+0`, `${problem.answer}/1`]) {
          const noted = diagnoseMistake(problem, unfinished);
          expect(noted?.patternId, `${label} ${unfinished}`).toBe("expression-left-unevaluated");
          expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).toMatch(/unevaluated expression/);
          expect(noted?.diagnosis ?? "", `${label} ${unfinished}`).not.toMatch(/\d/);
          expectCleanMath(noted?.diagnosis ?? "");
        }
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses domain-range-asymptotes slips cleanly without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "vertical-asymptote-linear" },
      { level: 2 as const, patternId: "horizontal-asymptote-ratio" },
      { level: 2 as const, patternId: "radical-domain-bound" },
      { level: 3 as const, patternId: "rational-vertical-asymptote-factored" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("domain-range-asymptotes", seed, spec.level, spec.patternId);
        const label = `domain-range-asymptotes:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses product-quotient-rules slips cleanly without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "product-rule-linear-quad" },
      { level: 2 as const, patternId: "product-rule-table-point" },
      { level: 2 as const, patternId: "quotient-rule-table-point" },
      { level: 3 as const, patternId: "quotient-rule-rational-point" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("product-quotient-rules", seed, spec.level, spec.patternId);
        const label = `product-quotient-rules:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses implicit-logarithmic-diff slips cleanly without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "implicit-circle-slope" },
      { level: 2 as const, patternId: "implicit-ellipse-slope" },
      { level: 2 as const, patternId: "implicit-product-xy" },
      { level: 3 as const, patternId: "log-diff-power-point" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("implicit-logarithmic-diff", seed, spec.level, spec.patternId);
        const label = `implicit-logarithmic-diff:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses lhopital-indeterminate-limits slips including false-L'Hopital without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "lhopital-exp-zero" },
      { level: 2 as const, patternId: "lhopital-infinity-quad" },
      { level: 2 as const, patternId: "lhopital-false-trigger" },
      { level: 3 as const, patternId: "lhopital-twice-exp-quad" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("lhopital-indeterminate-limits", seed, spec.level, spec.patternId);
        const label = `lhopital:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        if (spec.patternId === "lhopital-false-trigger") {
          expect(slips.some((s) => s.id === "lhopital-applied-non-indeterminate"), label).toBe(true);
        }
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses u-substitution-integrals du-scaling and bound slips without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "usub-linear-shifted-square" },
      { level: 2 as const, patternId: "usub-linear-scale-du" },
      { level: 2 as const, patternId: "usub-quad-power" },
      { level: 3 as const, patternId: "usub-shifted-bounds-root" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("u-substitution-integrals", seed, spec.level, spec.patternId);
        const label = `u-sub:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("diagnoses related-rates-optimization slips cleanly without revealing answers or digits", () => {
    const specs = [
      { level: 1 as const, patternId: "related-rates-expanding-circle" },
      { level: 2 as const, patternId: "related-rates-sliding-ladder" },
      { level: 2 as const, patternId: "optimization-fenced-area" },
      { level: 3 as const, patternId: "related-rates-cone-volume" },
    ] as const;

    for (const spec of specs) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("related-rates-optimization", seed, spec.level, spec.patternId);
        const label = `related-rates:${spec.patternId} seed ${seed}`;
        expect(problem.formatConstraint, label).toBe("evaluated-integer");
        const slips = problem.mistakePatterns ?? [];
        expect(slips[0]?.id, label).toBe("expression-left-unevaluated");
        for (const mistake of slips) {
          expect(mistake.diagnosis.length, `${label} ${mistake.id}`).toBeGreaterThan(40);
          expect(mistake.diagnosis, `${label} ${mistake.id}`).not.toMatch(/\d/);
          expectCleanMath(mistake.diagnosis);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId, `${label} ${mistake.id}`).toBe(
            mistake.id,
          );
          for (const canonical of [problem.answer, ...problem.acceptableAnswers]) {
            expect(
              mentorTextReveals(mistake.diagnosis, canonical),
              `${label} ${mistake.id} reveals ${canonical}`,
            ).toBe(false);
          }
        }
      }
    }
  }, 20_000);

  it("stays quiet on a correct answer and on an unrecognized miss", () => {
    const problem = generateProblem("two-step-equations", 12);
    expect(diagnoseMistake(problem, problem.answer)).toBeNull();
    expect(diagnoseMistake(problem, "x = " + problem.answer)).toBeNull();
    expect(diagnoseMistake(problem, "not-a-value")).toBeNull();
  });

  it("keeps every tagged slip wrong, specific, and KaTeX-clean", () => {
    for (const nodeId of MENTOR_NODES) {
      for (let seed = 1; seed <= 40; seed++) {
        const problem = generateProblem(nodeId, seed * 13 + 5);
        expect(problem.patternId, nodeId).toBeTruthy();
        expectCleanMath(problem.prompt);
        for (const step of problem.steps) expectCleanMath(step);
        for (const mistake of problem.mistakePatterns ?? []) {
          expect(
            checkMathAnswer(
              mistake.answer,
              problem.answer,
              problem.acceptableAnswers,
              problem.formatConstraint,
            ),
            `${nodeId} ${mistake.id} ${mistake.answer} == ${problem.answer}`,
          ).toBe(false);
          expect(diagnoseMistake(problem, mistake.answer)?.patternId).toBe(mistake.id);
          expect(mistake.diagnosis.length).toBeGreaterThan(40);
          expectCleanMath(mistake.diagnosis);
        }
      }
    }
  }, 20_000);
});

describe("fresh twin problems", () => {
  it("repeats the same pattern with a new prompt", () => {
    for (const nodeId of MENTOR_NODES) {
      for (let seed = 1; seed <= 12; seed++) {
        const problem = generateProblem(nodeId, seed * 17);
        const twin = generateFreshTwin(problem, 1000 + seed);
        expect(twin.nodeId).toBe(problem.nodeId);
        expect(twin.patternId).toBe(problem.patternId);
        expect(twin.prompt).not.toBe(problem.prompt);
        expect(checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers)).toBe(true);
        expect(twin.choices).toContain(twin.answer);
      }
    }
  });

  it("is deterministic for a seed and still varies an untagged skill", () => {
    const problem = generateProblem("slope-intercept", 5);
    expect(generateFreshTwin(problem, 9)).toEqual(generateFreshTwin(problem, 9));

    const place = generateProblem("place-value", 3);
    const twin = generateFreshTwin(place, 8);
    expect(twin.nodeId).toBe("place-value");
    expect(twin.prompt).not.toBe(place.prompt);
    expect(twin).not.toHaveProperty("difficulty");
  });

  it("keeps the asked-for difficulty and pattern on a fresh twin", () => {
    for (const level of [1, 3] as const) {
      const problem = generateProblem("derivatives-power-chain", 21, level);
      const twin = generateFreshTwin(problem, 400 + level);
      expect(twin.difficulty).toBe(level);
      expect(twin.patternId).toBe(problem.patternId);
      expect(twin.prompt).not.toBe(problem.prompt);
      expect(twin.id).toContain(`-d${level}-`);
      expect(twin.mistakePatterns?.length ?? 0).toBeGreaterThanOrEqual(1);
    }

    const core = generateProblem("two-step-equations", 12, 2);
    const coreTwin = generateFreshTwin(core, 80);
    expect(coreTwin.difficulty).toBe(2);
    expect(coreTwin.patternId).toBe(core.patternId);
    expect(coreTwin.id).toContain("-d2-");
  });

  it("keeps a canceled-limit fresh twin on the same pattern with a new prompt", () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const problem = generateProblem("limits-continuity", seed, 1, "canceled-limit");
      const twin = generateFreshTwin(problem, 900 + seed);
      expect(twin.nodeId).toBe("limits-continuity");
      expect(twin.patternId).toBe("canceled-limit");
      expect(twin.formatConstraint).toBe("canceled-quotient");
      expect(twin.difficulty).toBe(1);
      expect(twin.prompt).not.toBe(problem.prompt);
      expect(twin.graphPreset).toBeUndefined();
      expect(checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers, twin.formatConstraint)).toBe(
        true,
      );
    }
  });

  it("keeps a difference-quotient fresh twin on the same pattern with a new prompt", () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const problem = generateProblem("derivatives-power-chain", seed, 2, "difference-quotient");
      const twin = generateFreshTwin(problem, 900 + seed);
      expect(twin.nodeId).toBe("derivatives-power-chain");
      expect(twin.patternId).toBe("difference-quotient");
      expect(twin.formatConstraint).toBe("canceled-quotient");
      expect(twin.difficulty).toBe(2);
      expect(twin.prompt).not.toBe(problem.prompt);
      expect(twin.graphPreset).toBeUndefined();
      expect(checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers, twin.formatConstraint)).toBe(
        true,
      );
    }
  });

  it("keeps an ftc-both-bounds fresh twin on the same pattern with a new prompt", () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const problem = generateProblem("definite-integrals", seed, 2, "ftc-both-bounds");
      const twin = generateFreshTwin(problem, 900 + seed);
      expect(twin.nodeId).toBe("definite-integrals");
      expect(twin.patternId).toBe("ftc-both-bounds");
      expect(twin.formatConstraint).toBe("evaluated-integer");
      expect(twin.difficulty).toBe(2);
      expect(twin.prompt).not.toBe(problem.prompt);
      expect(twin.graphPreset?.f).toMatch(/^\d*x(\^\d+)?$/);
      expect(twin.graphPreset?.g).toBeUndefined();
      expect(twin.diagram?.kind).toBe("integral-area");
      expect(checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers, twin.formatConstraint)).toBe(
        true,
      );
    }
  });

  it("keeps an interval-extremum fresh twin on the same pattern with a new prompt", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("derivative-applications", seed, level, "interval-extremum");
        const twin = generateFreshTwin(problem, 900 + level * 20 + seed);
        expect(twin.nodeId).toBe("derivative-applications");
        expect(twin.patternId).toBe("interval-extremum");
        expect(twin.formatConstraint).toBe("evaluated-integer");
        expect(twin.difficulty).toBe(level);
        expect(twin.prompt).not.toBe(problem.prompt);
        expect(twin.graphPreset).toBeUndefined();
        expect(twin.diagram).toBeUndefined();
        expect(
          checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers, twin.formatConstraint),
        ).toBe(true);
      }
    }
  });

  it("keeps a rational canceled-quotient fresh twin on the same pattern", () => {
    const rows = [
      { level: 2 as const, patternId: "rational-cancel" },
      { level: 2 as const, patternId: "rational-product" },
      { level: 3 as const, patternId: "rational-square-cancel" },
    ];
    for (const row of rows) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem(
          "rational-radical-expressions",
          seed,
          row.level,
          row.patternId,
        );
        const twin = generateFreshTwin(problem, 900 + row.level * 20 + seed);
        expect(twin.nodeId).toBe("rational-radical-expressions");
        expect(twin.patternId).toBe(row.patternId);
        expect(twin.formatConstraint).toBe("canceled-quotient");
        expect(twin.difficulty).toBe(row.level);
        expect(twin.prompt).not.toBe(problem.prompt);
        expect(
          checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers, twin.formatConstraint),
        ).toBe(true);
        expect(twin.mistakePatterns?.some((item) => item.id === "rational-left-uncanceled")).toBe(true);
      }
    }
  });

  it("keeps a place-value fresh twin on the warm-up and the mastery check", () => {
    for (const level of [1, 3] as const) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const problem = generateProblem("place-value", seed * 21, level);
        const twin = generateFreshTwin(problem, 400 + level * 17 + seed);
        expect(twin.nodeId).toBe("place-value");
        expect(twin.difficulty).toBe(level);
        expect(twin.patternId).toBe(problem.patternId);
        expect(twin.prompt).not.toBe(problem.prompt);
        expect(twin.prompt).toMatch(/What is the value of the digit \$\d\$ in \$[\d,]+\$\?/);
        expect(twin.id).toContain(`-d${level}-`);
        expect(twin.steps.length).toBeGreaterThanOrEqual(2);
        expect(twin.mistakePatterns?.length ?? 0).toBeGreaterThanOrEqual(1);
        expect(checkMathAnswer(twin.answer, twin.answer, twin.acceptableAnswers)).toBe(true);
      }
    }
  });
});
