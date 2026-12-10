import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface CalcExpansionTools {
  randInt: (rng: Rng, min: number, max: number) => number;
  pick: <T>(rng: Rng, items: readonly T[]) => T;
  makeChoices: (rng: Rng, answer: string, distractors: string[]) => string[];
  attachMentor: (
    patternId: string,
    draft: ProblemDraft,
    mistakes: MistakePattern[],
  ) => ProblemDraft;
  formatFrac: (num: number, den: number) => string;
  formatLinear: (coeff: number, constant: number) => string;
}

export const CALC_EXPANSION_TARGET_SECONDS: Record<string, number> = {
  "domain-range-asymptotes": 32,
};

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.",
  };
}

function numericDistractors(answer: number, wrongs: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  for (const value of [...wrongs, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer + 4]) {
    if (used.has(value)) continue;
    used.add(value);
    out.push(String(value));
    if (out.length >= 3) break;
  }
  return out;
}

/** Clean LaTeX for $x^2 + bx + c$, omitting a zero linear term. */
function quadTex(b: number, c: number): string {
  let text = "x^2";
  if (b !== 0) {
    const abs = Math.abs(b);
    const body = abs === 1 ? "x" : `${abs}x`;
    text += b < 0 ? ` - ${body}` : ` + ${body}`;
  }
  if (c !== 0) {
    text += c < 0 ? ` - ${-c}` : ` + ${c}`;
  }
  return text;
}

/** ASCII preset `x^2-3*x-4`, omitting a zero linear term. */
function quadAscii(b: number, c: number): string {
  let text = "x^2";
  if (b === 1) text += "+x";
  else if (b === -1) text += "-x";
  else if (b > 0) text += `+${b}*x`;
  else if (b < 0) text += `${b}*x`;
  if (c > 0) text += `+${c}`;
  else if (c < 0) text += `${c}`;
  return text;
}

export function createCalcExpansionGenerators(
  tools: CalcExpansionTools,
): Record<string, (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft> {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function verticalAsymptoteLinear(rng: Rng): ProblemDraft {
    const num = randInt(rng, 2, 7);
    let absVa = randInt(rng, 2, 7);
    if (absVa === num) absVa = absVa === 7 ? 2 : absVa + 1;
    const sign = rng() < 0.5 ? 1 : -1;
    const va = sign * absVa;
    const denomTex = va > 0 ? `x - ${absVa}` : `x + ${absVa}`;
    const denomAscii = va > 0 ? `x-${absVa}` : `x+${absVa}`;
    return attachMentor(
      "vertical-asymptote-linear",
      {
        prompt: `Find the vertical asymptote of $f(x) = \\dfrac{${num}}{${denomTex}}$. Enter the $x$-value where $f$ is undefined.`,
        answer: String(va),
        acceptableAnswers: [String(va), `x = ${va}`],
        choices: makeChoices(rng, String(va), numericDistractors(va, [-va, num, va + 1, 0])),
        hint: "Set the denominator equal to zero and solve for $x$.",
        steps: [
          `Set the denominator equal to zero: $${denomTex} = 0$.`,
          `$x = ${va}$.`,
        ],
        graphPreset: { f: `${num}/(${denomAscii})` },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(va > 0 ? `0+${absVa}` : `0-${absVa}`),
        {
          id: "asymptote-sign-flip",
          answer: String(-va),
          diagnosis:
            "The sign was not reversed when solving the denominator equal to zero. Set the denominator equal to zero and isolate $x$ to locate the vertical asymptote.",
        },
        {
          id: "asymptote-read-numerator",
          answer: String(num),
          diagnosis:
            "The numerator sets the vertical stretch, not where the function is undefined. A vertical asymptote occurs only where the denominator equals zero.",
        },
      ],
    );
  }

  function horizontalAsymptoteRatio(rng: Rng): ProblemDraft {
    const c = randInt(rng, 2, 4);
    const ratio = randInt(rng, 2, 6);
    const a = c * ratio;
    let b = randInt(rng, 1, 7);
    if (b === ratio) b = ratio + 1;
    let d = randInt(rng, 1, 7);
    if (a * d === b * c) d += 1;
    return attachMentor(
      "horizontal-asymptote-ratio",
      {
        prompt: `Find the horizontal asymptote of $f(x) = \\dfrac{${a}x + ${b}}{${c}x - ${d}}$. Enter the $y$-value.`,
        answer: String(ratio),
        acceptableAnswers: [String(ratio), `y = ${ratio}`],
        choices: makeChoices(rng, String(ratio), numericDistractors(ratio, [a, b, c, ratio + 1])),
        hint: "When numerator and denominator have the same degree, divide their leading coefficients.",
        steps: [
          `The degrees match, so divide the leading coefficients: $\\dfrac{${a}}{${c}}$.`,
          `$\\dfrac{${a}}{${c}} = ${ratio}$, so the horizontal asymptote is $y = ${ratio}$.`,
        ],
        graphPreset: { f: `(${a}*x+${b})/(${c}*x-${d})` },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}/${c}`),
        {
          id: "asymptote-numerator-lead",
          answer: String(a),
          diagnosis:
            "That uses only the leading coefficient of the numerator. When the degrees match, divide the numerator leading coefficient by the denominator leading coefficient.",
        },
        {
          id: "asymptote-constant-term",
          answer: String(b),
          diagnosis:
            "Constant terms fade away as $x$ grows large. Compare only the leading terms of the numerator and denominator to find the horizontal asymptote.",
        },
      ],
    );
  }

  function radicalDomainBound(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 4);
    const absBound = randInt(rng, 1, 5);
    const sign = rng() < 0.5 ? 1 : -1;
    const bound = sign * absBound;
    const k = a * bound;
    const insideTex = k > 0 ? `${a}x - ${k}` : `${a}x + ${-k}`;
    return attachMentor(
      "radical-domain-bound",
      {
        prompt: `Find the smallest real number $x$ in the domain of $f(x) = \\sqrt{${insideTex}}$.`,
        answer: String(bound),
        acceptableAnswers: [String(bound), `x = ${bound}`],
        choices: makeChoices(rng, String(bound), numericDistractors(bound, [k, -bound, a, bound + 1])),
        hint: "Set the expression inside the square root greater than or equal to zero, then solve for $x$.",
        steps: [
          `Require a nonnegative radicand: $${insideTex} \\ge 0$.`,
          `Solving gives $x \\ge ${bound}$, so the smallest domain value is $${bound}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${k}/${a}`),
        {
          id: "domain-forgot-divide",
          answer: String(k),
          diagnosis:
            "The constant was moved across without dividing by the coefficient of $x$. Set the radicand greater than or equal to zero and divide to isolate $x$.",
        },
        {
          id: "domain-sign-flip",
          answer: String(-bound),
          diagnosis:
            "The sign went the wrong way when solving the radicand equal to zero. Move the constant across carefully before dividing by the coefficient of $x$.",
        },
      ],
    );
  }

  function rationalVerticalFactored(rng: Rng): ProblemDraft {
    const hole = randInt(rng, 1, 5);
    const va = pick(
      rng,
      [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].filter((v) => v !== hole && v !== -hole),
    );
    const b = -(hole + va);
    const c = hole * va;
    const other = va > 0 ? `- ${va}` : `+ ${-va}`;
    return attachMentor(
      "rational-vertical-asymptote-factored",
      {
        prompt: `Find the vertical asymptote of $f(x) = \\dfrac{x - ${hole}}{${quadTex(b, c)}}$. Enter the $x$-value (not the removable hole).`,
        answer: String(va),
        acceptableAnswers: [String(va), `x = ${va}`],
        choices: makeChoices(rng, String(va), numericDistractors(va, [hole, -va, b, c])),
        hint: "Factor the denominator and cancel the shared factor with the numerator. The remaining denominator root is the vertical asymptote.",
        steps: [
          `Factor the denominator: $${quadTex(b, c)} = (x - ${hole})(x ${other})$.`,
          `Cancel $x - ${hole}$. That shared factor is a removable hole at $x = ${hole}$.`,
          `The remaining factor is zero at $x = ${va}$, which is the vertical asymptote.`,
        ],
        graphPreset: { f: `(x-${hole})/(${quadAscii(b, c)})` },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${c}/${hole}`),
        {
          id: "asymptote-picked-hole",
          answer: String(hole),
          diagnosis:
            "That root also zeroes the numerator, so the shared factor cancels and creates a removable hole instead of a vertical asymptote. Use the leftover denominator root.",
        },
        {
          id: "asymptote-sign-flip",
          answer: String(-va),
          diagnosis:
            "Check the sign of the remaining denominator root. After factoring and canceling the shared factor, set the remaining linear factor equal to zero.",
        },
      ],
    );
  }

  return {
    "domain-range-asymptotes": (rng, difficulty) => {
      if (difficulty === 1) return verticalAsymptoteLinear(rng);
      if (difficulty === 3) return rationalVerticalFactored(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return horizontalAsymptoteRatio(rng);
      return radicalDomainBound(rng);
    },
  };
}
