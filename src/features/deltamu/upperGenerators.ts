import type {
  IntegralAreaSpec,
  ParabolaSpec,
  UnitCircleSpec,
  VectorSpec,
} from "@/features/stem/sampleLessons";
import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem, MistakePattern } from "./types";
import { createUpperRamps, unreducedRadianSlip } from "./upperRamps";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface UpperTools {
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

export const UPPER_TARGET_SECONDS: Record<string, number> = {
  "polynomial-operations": 34,
  "quadratic-formula": 36,
  "rational-radical-expressions": 34,
  "exponentials-logarithms": 30,
  "complex-numbers": 32,
  "sequences-series": 30,
  "unit-circle-radians": 32,
  "trig-identities-equations": 34,
  "function-composition-inverses": 32,
  "vectors-polar-intro": 30,
  "limits-continuity": 34,
  "derivatives-power-chain": 34,
  "derivative-applications": 36,
  "definite-integrals": 36,
  "matrix-operations": 34,
  "determinants-inverses": 34,
  "eigenvalues-transformations": 38,
};

/** Coefficients from highest power down to the constant term. */
function formatPoly(highToLow: readonly number[]): string {
  const degree = highToLow.length - 1;
  const parts: string[] = [];
  highToLow.forEach((coeff, index) => {
    if (coeff === 0) return;
    const power = degree - index;
    const abs = Math.abs(coeff);
    let body = "";
    if (power === 0) body = String(abs);
    else if (power === 1) body = abs === 1 ? "x" : `${abs}x`;
    else body = abs === 1 ? `x^${power}` : `${abs}x^${power}`;
    if (parts.length === 0) parts.push(coeff < 0 ? `-${body}` : body);
    else parts.push(coeff < 0 ? `- ${body}` : `+ ${body}`);
  });
  return parts.length === 0 ? "0" : parts.join(" ");
}

function shiftPoly(highToLow: readonly number[], index: number, delta: number): number[] {
  const next = [...highToLow];
  next[index] = (next[index] ?? 0) + delta;
  return next;
}

function polyDistractors(highToLow: readonly number[]): string[] {
  const answer = formatPoly(highToLow);
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  const tweaks: Array<[number, number]> = [
    [0, 1],
    [highToLow.length - 1, 1],
    [0, -1],
    [Math.min(1, highToLow.length - 1), 1],
    [highToLow.length - 1, -1],
  ];
  for (const [index, delta] of tweaks) {
    const text = formatPoly(shiftPoly(highToLow, index, delta));
    if (seen.has(text) || text === "0") continue;
    seen.add(text);
    out.push(text);
    if (out.length >= 3) break;
  }
  return out;
}

function binom(k: number): string {
  if (k === 0) return "(x)";
  if (k > 0) return `(x+${k})`;
  return `(x-${-k})`;
}

function orderedFactors(p: number, q: number): string {
  return p <= q ? `${binom(p)}${binom(q)}` : `${binom(q)}${binom(p)}`;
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

function fractionDistractors(
  formatFrac: UpperTools["formatFrac"],
  num: number,
  den: number,
): string[] {
  const answer = formatFrac(num, den);
  const value = num / den;
  const candidates: Array<[number, number]> = [
    [den, num],
    [num, den + 1],
    [num + 1, den],
    [num + den, den],
    [1, den],
    [num, den + 2],
  ];
  const out: string[] = [];
  const seen = new Set<string>([answer]);
  for (const [n, d] of candidates) {
    if (d === 0) continue;
    if (Math.abs(n / d - value) < 1e-9) continue;
    const text = formatFrac(n, d);
    if (seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= 3) break;
  }
  return out;
}

function pairText(x: number, y: number): string {
  return `(${x}, ${y})`;
}

function pairDistractors(x: number, y: number): string[] {
  const answer = pairText(x, y);
  const candidates = [
    pairText(y, x),
    pairText(x + 1, y),
    pairText(x, y + 1),
    pairText(x - 1, y),
    pairText(-x, y),
    pairText(x + y, 0),
  ];
  const out: string[] = [];
  const seen = new Set<string>([answer]);
  for (const text of candidates) {
    if (seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= 3) break;
  }
  return out;
}

function complexText(real: number, imag: number): string {
  const imagBody = Math.abs(imag) === 1 ? "i" : `${Math.abs(imag)}i`;
  if (real === 0) return imag < 0 ? `-${imagBody}` : imagBody;
  return `${real} ${imag < 0 ? "-" : "+"} ${imagBody}`;
}

function pmatrix(a: number, b: number, c: number, d: number): string {
  return `\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}`;
}

function avoidZero(rng: Rng, randInt: UpperTools["randInt"], min: number, max: number): number {
  let value = 0;
  for (let attempt = 0; attempt < 8 && value === 0; attempt++) {
    value = randInt(rng, min, max);
  }
  return value === 0 ? 1 : value;
}

const RADIANS = [
  { deg: 30, rad: "pi/6", sin: "1/2", cos: "sqrt(3)/2" },
  { deg: 45, rad: "pi/4", sin: "sqrt(2)/2", cos: "sqrt(2)/2" },
  { deg: 60, rad: "pi/3", sin: "sqrt(3)/2", cos: "1/2" },
  { deg: 90, rad: "pi/2", sin: "1", cos: "0" },
  { deg: 120, rad: "2pi/3", sin: "sqrt(3)/2", cos: "-1/2" },
  { deg: 180, rad: "pi", sin: "0", cos: "-1" },
  { deg: 270, rad: "3pi/2", sin: "-1", cos: "0" },
  { deg: 360, rad: "2pi", sin: "0", cos: "1" },
] as const;

const RADIAN_POOL = ["pi/6", "pi/4", "pi/3", "pi/2", "2pi/3", "pi", "3pi/2", "2pi", "pi/5"];
const TRIG_VALUE_POOL = ["0", "1", "-1", "1/2", "-1/2", "sqrt(2)/2", "sqrt(3)/2"];

function exactTrigSlip(answer: string): { answer: string; diagnosis: string } | null {
  const unfinished: Record<string, string> = {
    "0": "0.0",
    "1": "1.0",
    "-1": "-1.0",
    "1/2": "0.5",
    "-1/2": "-0.5",
    "sqrt(2)/2": "sqrt(8)/4",
    "sqrt(3)/2": "sqrt(12)/4",
  };
  const slipped = unfinished[answer];
  if (!slipped) return null;
  return {
    answer: slipped,
    diagnosis: "That value matches, but it is not written in simplest exact form.",
  };
}

function trigValueLatex(value: string): string {
  if (value === "sqrt(2)/2") return "\\sqrt{2}/2";
  if (value === "sqrt(3)/2") return "\\sqrt{3}/2";
  if (value === "1/2") return "\\frac{1}{2}";
  if (value === "-1/2") return "-\\frac{1}{2}";
  return value;
}

function poolExcept(answer: string, pool: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>([answer]);
  for (const item of pool) {
    if (seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= 3) break;
  }
  return out;
}

const TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
] as const;

const INTEGRALS = [
  { coeff: 1, n: 1, b: 2 },
  { coeff: 1, n: 1, b: 4 },
  { coeff: 2, n: 1, b: 3 },
  { coeff: 1, n: 2, b: 3 },
  { coeff: 3, n: 2, b: 2 },
  { coeff: 1, n: 3, b: 2 },
  { coeff: 2, n: 1, b: 5 },
  { coeff: 4, n: 2, b: 3 },
  { coeff: 1, n: 1, b: 6 },
  { coeff: 2, n: 3, b: 2 },
] as const;

function intPow(base: number, exp: number): number {
  let value = 1;
  for (let i = 0; i < exp; i++) value *= base;
  return value;
}

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.",
  };
}

const UNIMODULAR = [
  [2, 1, 1, 1],
  [3, 1, 2, 1],
  [3, 2, 1, 1],
  [4, 1, 3, 1],
  [2, 1, 3, 2],
  [3, 1, 5, 2],
  [1, 2, 0, 1],
  [4, 3, 1, 1],
] as const;

export function createUpperGenerators(
  tools: UpperTools,
): Record<string, (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft> {
  const { randInt, pick, makeChoices, attachMentor, formatFrac, formatLinear } = tools;
  const upperRamps = createUpperRamps(tools);

  function polynomialWarmup(rng: Rng): ProblemDraft {
    const a1 = randInt(rng, 1, 5);
    const b1 = randInt(rng, 1, 5);
    const a0 = randInt(rng, 1, 6);
    const b0 = randInt(rng, 1, 6);
    const sum = [a1 + b1, a0 + b0];
    const answer = formatPoly(sum);
    const left = formatPoly([a1, a0]);
    const right = formatPoly([b1, b0]);
    const addedExponents = formatPoly([a1 + b1, 0, a0 + b0]);
    return attachMentor(
      "poly-add",
      {
        prompt: `Add $(${left}) + (${right})$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [
          addedExponents,
          formatPoly([a1 + b1, a0 + b0 + 1]),
          formatPoly([a1 + b1 + 1, a0 + b0]),
        ]),
        hint: "Add the coefficients of matching powers. The powers themselves stay put.",
        steps: [
          `$x$ terms: $${a1} + ${b1} = ${a1 + b1}$.`,
          `Constants: $${a0} + ${b0} = ${a0 + b0}$.`,
          `The sum is $${answer}$.`,
        ],
      },
      [
        {
          id: "poly-added-exponents",
          answer: addedExponents,
          diagnosis:
            "Like terms add their coefficients. The powers themselves stay put, so adding the $x$ terms does not create an $x^2$ term.",
        },
      ],
    );
  }

  function polynomialMastery(rng: Rng): ProblemDraft {
    const p = randInt(rng, 1, 5);
    const q = randInt(rng, 1, 6);
    const middle = 2 * q + p;
    const coeffs = [2, middle, p * q];
    const answer = formatPoly(coeffs);
    const expr = `(2x + ${p})(x + ${q})`;
    const wrongMiddle = formatPoly([2, p + q, p * q]);
    return attachMentor(
      "poly-expand-nonmonic",
      {
        prompt: `Expand $${expr}$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [
          wrongMiddle,
          formatPoly([1, middle, p * q]),
          formatPoly([2, middle, p + q]),
        ]),
        hint: "Distribute each term of the first binomial across the second. The middle coefficient adds both cross terms.",
        steps: [
          `First terms: $2x \\cdot x = 2x^2$.`,
          `Cross terms: $2x \\cdot ${q} + ${p} \\cdot x = ${middle}x$.`,
          `Constants: $${p} \\cdot ${q} = ${p * q}$. So $${expr} = ${answer}$.`,
        ],
        formatConstraint: "expanded-polynomial",
      },
      [
        {
          id: "left-unexpanded",
          answer: expr,
          diagnosis:
            "That product is still unexpanded. Distribute each factor and combine like powers.",
        },
        {
          id: "poly-added-constants",
          answer: wrongMiddle,
          diagnosis: `The middle coefficient missed the factor of $2$ on the first cross term. $2x \\cdot ${q}$ and $${p} \\cdot x$ add to $${middle}x$, not $${p + q}x$.`,
        },
      ],
    );
  }

  function quadraticWarmup(rng: Rng): ProblemDraft {
    const b = randInt(rng, -6, 6);
    let c = randInt(rng, -5, 5);
    if (c === 0) c = 2;
    const disc = b * b - 4 * c;
    const added = b * b + 4 * c;
    const expr = formatPoly([1, b, c]);
    const vertexX = -b / 2;
    return attachMentor(
      "quadratic-discriminant",
      {
        prompt: `Find the discriminant of $${expr} = 0$.`,
        answer: String(disc),
        acceptableAnswers: [String(disc)],
        choices: makeChoices(rng, String(disc), numericDistractors(disc, [added, b * b, c])),
        hint: "The discriminant is $b^2 - 4ac$.",
        steps: [
          `Here $a = 1$, $b = ${b}$, and $c = ${c}$.`,
          `$b^2 - 4ac = ${b * b} - 4 \\cdot ${c} = ${disc}$.`,
        ],
        graphPreset: { f: expr },
        diagram: {
          kind: "parabola",
          a: 1,
          b,
          c,
          vertexX,
          vertexY: vertexX * vertexX + b * vertexX + c,
          showLabels: false,
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${b})^2-4*(${c})`),
        {
          id: "discriminant-sign",
          answer: String(added),
          diagnosis:
            "The discriminant subtracts $4ac$. Adding $4ac$ to $b^2$ counts the roots incorrectly.",
        },
      ],
    );
  }

  function quadraticMastery(rng: Rng): ProblemDraft {
    const half = randInt(rng, 1, 5);
    const p = half * 2;
    let q = randInt(rng, 1, 7);
    if (q === half) q = q === 7 ? 1 : q + 1;
    const larger = Math.max(half, q);
    const smaller = Math.min(half, q);
    const b = -(2 * q + p);
    const c = p * q;
    const expr = formatPoly([2, b, c]);
    const vertexX = -b / 4;
    return attachMentor(
      "quadratic-larger-root",
      {
        prompt: `What is the larger real solution of $${expr} = 0$?`,
        answer: String(larger),
        acceptableAnswers: [String(larger), `x = ${larger}`],
        choices: makeChoices(
          rng,
          String(larger),
          numericDistractors(larger, [smaller, c, -b, half + q]),
        ),
        hint: "Use the quadratic formula, or factor as $(2x - p)(x - q)$. Take the larger root.",
        steps: [
          `$${expr} = (2x - ${p})(x - ${q})$.`,
          `The roots are $${half}$ and $${q}$.`,
          `The larger root is $${larger}$.`,
        ],
        diagram: {
          kind: "parabola",
          a: 2,
          b,
          c,
          roots: [smaller, larger],
          vertexX,
          vertexY: 2 * vertexX * vertexX + b * vertexX + c,
          showLabels: false,
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(-(${b})+sqrt(${b * b - 8 * c}))/4`),
        {
          id: "quadratic-smaller-root",
          answer: String(smaller),
          diagnosis:
            "That is the smaller root. The larger solution is the one farther to the right on the number line.",
        },
      ],
    );
  }

  function derivativeWarmup(rng: Rng): ProblemDraft {
    const coeff = randInt(rng, 1, 5);
    const power = randInt(rng, 2, 5);
    const next = coeff * power;
    const coeffs = [next, ...Array(power - 1).fill(0)];
    const answer = formatPoly(coeffs);
    return attachMentor(
      "power-rule",
      {
        prompt: `Find $\\dfrac{d}{dx}\\left(${coeff === 1 ? "" : coeff}x^{${power}}\\right)$ as a monomial in $x$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, polyDistractors(coeffs)),
        hint: "Multiply by the old exponent, then reduce the exponent by $1$.",
        steps: [
          `The exponent $${power}$ comes down as a coefficient.`,
          `$${coeff} \\cdot ${power} x^{${power - 1}} = ${answer}$.`,
        ],
        graphPreset: { f: formatPoly([coeff, ...Array(power).fill(0)]) },
      },
      [
        {
          id: "power-forgot-coefficient",
          answer: formatPoly([power, ...Array(power - 1).fill(0)]),
          diagnosis:
            "The power rule multiplies by both the original coefficient and the exponent. Using only the exponent drops the coefficient.",
        },
        {
          id: "power-kept-the-original",
          answer: formatPoly([coeff, ...Array(power).fill(0)]),
          diagnosis:
            "This is the original power, not its derivative. The power rule multiplies by the exponent and then lowers that exponent by $1$.",
        },
      ],
    );
  }

  function productRulePoint(rng: Rng): ProblemDraft {
    const at = randInt(rng, 1, 4);
    const left = randInt(rng, 1, 6);
    let right = randInt(rng, 1, 6);
    let slope = 2 * at + left + right;
    let value = (at + left) * (at + right);
    if (slope === value) {
      right += 2;
      slope = 2 * at + left + right;
      value = (at + left) * (at + right);
    }
    const answer = String(slope);
    return attachMentor(
      "product-rule-point",
      {
        prompt: `If $f(x) = (x+${left})(x+${right})$, what is $f'(${at})$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          numericDistractors(slope, [2 * at + left, value, at + left + right, 1]),
        ),
        hint: "The product rule adds each factor times the other factor's derivative. Both derivatives are $1$.",
        steps: [
          `$f'(x) = (x+${right}) + (x+${left}) = 2x + ${left + right}$.`,
          `$f'(${at}) = 2 \\cdot ${at} + ${left + right} = ${slope}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`2*${at}+${left + right}`),
        {
          id: "product-dropped-a-constant",
          answer: String(2 * at + left),
          diagnosis: `Each factor contributes its constant term under the product rule. Keep both constants when adding the two product-rule terms before substituting.`,
        },
        {
          id: "product-evaluated-original",
          answer: String(value),
          diagnosis: `That is $f(${at})$, not $f'(${at})$. Differentiate first: $f'(x) = 2x + ${left + right}$.`,
        },
      ],
    );
  }

  function quotientRulePoint(rng: Rng): ProblemDraft {
    const at = randInt(rng, 1, 4);
    const left = randInt(rng, 1, 5);
    const gap = randInt(rng, 1, 4);
    const right = left + gap;
    const den = (at + right) * (at + right);
    const answer = formatFrac(gap, den);
    const unsquared = formatFrac(gap, at + right);
    const flipped = formatFrac(den, gap);
    return attachMentor(
      "quotient-rule-point",
      {
        prompt: `If $f(x) = \\dfrac{x+${left}}{x+${right}}$, what is $f'(${at})$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [unsquared, flipped, formatFrac(gap, den + 1), String(gap)]),
        hint: "The quotient rule numerator is low times high' minus high times low'. Both derivatives are $1$, so the numerator is the gap between the constants.",
        steps: [
          `$f'(x) = \\dfrac{(x+${right}) - (x+${left})}{(x+${right})^2} = \\dfrac{${gap}}{(x+${right})^2}$.`,
          `$f'(${at}) = \\dfrac{${gap}}{${den}}${answer === `${gap}/${den}` ? "" : ` = ${answer}`}$.`,
        ],
      },
      [
        {
          id: "quotient-forgot-square",
          answer: unsquared,
          diagnosis: `The denominator of the quotient rule must be squared before substituting. Recompute the fraction with the squared denominator at $x = ${at}$.`,
        },
        {
          id: "quotient-flipped",
          answer: flipped,
          diagnosis: `The numerator and denominator were swapped. Keep the constant gap on top and the squared denominator on the bottom.`,
        },
      ],
    );
  }

  function derivativeMastery(rng: Rng): ProblemDraft {
    const mode = randInt(rng, 0, 2);
    if (mode === 1) return productRulePoint(rng);
    if (mode === 2) return quotientRulePoint(rng);
    const at = randInt(rng, 1, 4);
    const k = randInt(rng, 1, 5);
    const inside = at * at + k;
    const answer = 6 * at * inside * inside;
    const forgotInner = 3 * inside * inside;
    const forgotOuter = 2 * at * inside * inside;
    return attachMentor(
      "chain-rule-point",
      {
        prompt: `If $f(x) = (x^2 + ${k})^3$, what is $f'(${at})$?`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(
          rng,
          String(answer),
          numericDistractors(answer, [forgotInner, forgotOuter, inside * inside * inside, answer + k]),
        ),
        hint: "The chain rule multiplies the derivative of the outside power by the derivative of the inside.",
        steps: [
          `$f'(x) = 3(x^2 + ${k})^2 \\cdot 2x = 6x(x^2 + ${k})^2$.`,
          `$f'(${at}) = 6 \\cdot ${at} \\cdot ${inside}^2 = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`6*${at}*${inside}^2`),
        {
          id: "chain-forgot-inner",
          answer: String(forgotInner),
          diagnosis:
            "The outside power contributes $3(x^2 + k)^2$, and the inside $x^2$ contributes another factor of $2x$. Both factors belong in the product.",
        },
        {
          id: "chain-forgot-outer",
          answer: String(forgotOuter),
          diagnosis:
            "The outside power is $3$, not $1$. The chain rule brings that exponent down before multiplying by the derivative of the inside.",
        },
      ],
    );
  }

  function expWarmup(rng: Rng): ProblemDraft {
    const coeff = randInt(rng, 2, 9);
    const answer = coeff * 4;
    return attachMentor(
      "exp-evaluate",
      {
        prompt: `Evaluate $${coeff} \\cdot 2^{2}$.`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), numericDistractors(answer, [coeff * 2, 4, coeff + 4, 2])),
        hint: "Evaluate the power of $2$ first, then multiply by the coefficient.",
        steps: [
          `$2^{2} = 4$.`,
          `$${coeff} \\cdot 4 = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${coeff}*2^2`),
        {
          id: "exp-multiplied-exponent",
          answer: String(coeff * 2),
          diagnosis:
            "The exponent says how many times to multiply the base by itself. It is not a factor you multiply by the coefficient directly.",
        },
      ],
    );
  }

  function expMastery(rng: Rng): ProblemDraft {
    const k = randInt(rng, 3, 9);
    const answer = k - 1;
    return attachMentor(
      "exp-solve-shift",
      {
        prompt: `Solve $2^{x+1} = 2^{${k}}$.`,
        answer: String(answer),
        acceptableAnswers: [String(answer), `x = ${answer}`],
        choices: makeChoices(rng, String(answer), numericDistractors(answer, [k, k + 1, 1, answer + 2])),
        hint: "Equal powers of the same base have equal exponents. The left exponent is $x + 1$, so subtract $1$.",
        steps: [
          `The exponents match: $x + 1 = ${k}$.`,
          `$x = ${k} - 1 = ${answer}$.`,
        ],
        graphPreset: { f: "2^(x+1)" },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${k}-1`),
        {
          id: "exp-forgot-shift",
          answer: String(k),
          diagnosis:
            "The exponents are equal, but the exponent on the left is $x + 1$, not $x$. Subtract $1$ to solve for $x$.",
        },
      ],
    );
  }

  function tangentWarmup(rng: Rng): ProblemDraft {
    const [opp, adj, hyp] = pick(rng, TRIPLES);
    const circle: UnitCircleSpec = {
      kind: "unit-circle",
      degrees: Math.round((Math.atan2(opp, adj) * 180) / Math.PI),
      sineLabel: formatFrac(opp, hyp),
      cosineLabel: formatFrac(adj, hyp),
      showLabels: true,
    };
    const answer = formatFrac(opp, adj);
    return attachMentor(
      "tangent-ratio",
      {
        prompt: `If $\\sin\\theta = ${formatFrac(opp, hyp)}$ and $\\cos\\theta = ${formatFrac(adj, hyp)}$, what is $\\tan\\theta$ as a simplified fraction?`,
        answer,
        acceptableAnswers: [answer, `${opp}/${adj}`],
        choices: makeChoices(
          rng,
          answer,
          fractionDistractors(formatFrac, opp, adj).concat([
            formatFrac(adj, opp),
            formatFrac(opp, hyp),
            formatFrac(adj, hyp),
          ]),
        ),
        hint: "Tangent is sine divided by cosine, which is opposite over adjacent.",
        steps: [
          `$\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}$.`,
          `$\\dfrac{${opp}/${hyp}}{${adj}/${hyp}} = \\dfrac{${opp}}{${adj}}$.`,
        ],
        formatConstraint: "simplified-fraction",
        diagram: circle,
      },
      [
        {
          id: "tangent-reciprocal",
          answer: formatFrac(adj, opp),
          diagnosis:
            "That ratio is adjacent over opposite, which is cotangent. Tangent is opposite over adjacent.",
        },
      ],
    );
  }

  function cosineMastery(rng: Rng): ProblemDraft {
    const [opp, adj, hyp] = pick(rng, TRIPLES);
    const circle: UnitCircleSpec = {
      kind: "unit-circle",
      degrees: Math.round((Math.atan2(opp, adj) * 180) / Math.PI),
      sineLabel: formatFrac(opp, hyp),
      cosineLabel: formatFrac(adj, hyp),
      showLabels: true,
    };
    const num = adj * adj - opp * opp;
    const den = hyp * hyp;
    const answer = formatFrac(num, den);
    const sineDouble = formatFrac(2 * opp * adj, den);
    return attachMentor(
      "double-angle-cosine",
      {
        prompt: `If $\\sin\\theta = ${formatFrac(opp, hyp)}$ and $\\cos\\theta = ${formatFrac(adj, hyp)}$, what is $\\cos 2\\theta$ as a simplified fraction?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          fractionDistractors(formatFrac, num, den).concat([
            sineDouble,
            formatFrac(opp, adj),
            formatFrac(adj * adj + opp * opp, den),
          ]),
        ),
        hint: "Use $\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta$, which is $(\\mathrm{adj}^2 - \\mathrm{opp}^2)/\\mathrm{hyp}^2$.",
        steps: [
          `$\\cos 2\\theta = \\left(\\dfrac{${adj}}{${hyp}}\\right)^2 - \\left(\\dfrac{${opp}}{${hyp}}\\right)^2$.`,
          `$= \\dfrac{${adj * adj} - ${opp * opp}}{${den}} = ${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
        diagram: circle,
      },
      [
        {
          id: "double-angle-used-sine",
          answer: sineDouble,
          diagnosis:
            "That is $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$. Cosine of the double angle is $\\cos^2\\theta - \\sin^2\\theta$.",
        },
      ],
    );
  }

  function limitWarmup(rng: Rng): ProblemDraft {
    const m = randInt(rng, 1, 6);
    const b = randInt(rng, 1, 8);
    const a = randInt(rng, 1, 5);
    const answer = m * a + b;
    const dropped = m * a;
    return attachMentor(
      "limit-polynomial",
      {
        prompt: `Evaluate $\\lim_{x \\to ${a}} (${formatLinear(m, b)})$.`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), numericDistractors(answer, [dropped, m + b, a, b])),
        hint: "A linear polynomial is continuous, so substitute the input.",
        steps: [
          `Substitute $x = ${a}$.`,
          `$${m} \\cdot ${a} + ${b} = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${m}*${a}+${b}`),
        {
          id: "limit-dropped-constant",
          answer: String(dropped),
          diagnosis:
            "The constant term still belongs in the value. Substituting into $mx + b$ adds $b$ after multiplying the slope by the input.",
        },
      ],
    );
  }

  function limitMastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    const cube = a * a * a;
    const square = a * a;
    const answer = 3 * square;
    return attachMentor(
      "limit-difference-of-cubes",
      {
        prompt: `Evaluate $\\lim_{x \\to ${a}} \\dfrac{x^3 - ${cube}}{x - ${a}}$.`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), ["0", String(square), String(cube), String(a)]),
        hint: "Factor $x^3 - a^3$ as $(x - a)(x^2 + ax + a^2)$, cancel the shared factor, then substitute.",
        steps: [
          `$x^3 - ${cube} = (x - ${a})(x^2 + ${a}x + ${square})$.`,
          `For $x \\neq ${a}$ the quotient equals $x^2 + ${a}x + ${square}$.`,
          `The limit is $${square} + ${square} + ${square} = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`3*${a}^2`),
        {
          id: "limit-plugged-hole",
          answer: "0",
          diagnosis:
            "Substituting directly makes the denominator $0$. Cancel the shared factor first. The limit is $3a^2$, not $0$.",
        },
        {
          id: "limit-one-square-term",
          answer: String(square),
          diagnosis:
            "Canceling leaves three terms that each equal $a^2$. Keeping only one of them drops the factor of $3$.",
        },
      ],
    );
  }

  function vertexWarmup(rng: Rng): ProblemDraft {
    const s = pick(rng, [2, 4, 6, 8, 10]);
    const vertex = s / 2;
    const minimum: ParabolaSpec = {
      kind: "parabola",
      a: 1,
      b: -s,
      c: 0,
      vertexX: vertex,
      vertexY: -(s * s) / 4,
      showLabels: false,
    };
    return attachMentor(
      "vertex-x",
      {
        prompt: `Find the $x$-coordinate of the minimum of $f(x) = x^2 - ${s}x$.`,
        answer: String(vertex),
        acceptableAnswers: [String(vertex), `x = ${vertex}`],
        choices: makeChoices(rng, String(vertex), numericDistractors(vertex, [s, -vertex, 0, s * s])),
        hint: "Set $f'(x) = 0$. For $x^2 - sx$ the critical point is $s/2$.",
        steps: [
          `$f'(x) = 2x - ${s}$.`,
          `$2x - ${s} = 0$ gives $x = ${vertex}$.`,
        ],
        diagram: minimum,
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${s}/2`),
        {
          id: "vertex-used-linear-coeff",
          answer: String(s),
          diagnosis:
            "The linear coefficient is not the vertex. Set the derivative $f'(x)$ equal to zero and halve the linear coefficient.",
        },
      ],
    );
  }

  function vertexMastery(rng: Rng): ProblemDraft {
    const s = pick(rng, [2, 4, 6, 8, 10]);
    const c = randInt(rng, 1, 9);
    const vertex = s / 2;
    const bare = (s * s) / 4;
    const value = bare + c;
    const maximum: ParabolaSpec = {
      kind: "parabola",
      a: -1,
      b: s,
      c,
      vertexX: vertex,
      vertexY: value,
      showLabels: false,
    };
    return attachMentor(
      "vertex-max-value",
      {
        prompt: `Find the maximum value of $f(x) = -x^2 + ${s}x + ${c}$.`,
        answer: String(value),
        acceptableAnswers: [String(value)],
        choices: makeChoices(rng, String(value), numericDistractors(value, [vertex, bare, s, 0])),
        hint: "The maximum sits where $f'(x) = 0$. Evaluate $f$ there. The constant shifts that height.",
        steps: [
          `$f'(x) = -2x + ${s} = 0$ gives $x = ${vertex}$.`,
          `$f(${vertex}) = ${bare} + ${c} = ${value}$.`,
        ],
        diagram: maximum,
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${s}^2/4+${c}`),
        {
          id: "reported-critical-x",
          answer: String(vertex),
          diagnosis:
            "That is where the maximum happens, not the maximum value. Substitute that input back into $f$.",
        },
        {
          id: "vertex-forgot-constant",
          answer: String(bare),
          diagnosis:
            "That is only the peak height before the vertical shift. Include the constant term $c$ when evaluating $f$ at the critical point.",
        },
      ],
    );
  }

  function integralWarmup(rng: Rng): ProblemDraft {
    const b = pick(rng, [2, 4, 6, 8]);
    const area = (b * b) / 2;
    const region: IntegralAreaSpec = {
      kind: "integral-area",
      from: 0,
      to: b,
      power: 1,
      coeff: 1,
    };
    return attachMentor(
      "definite-power",
      {
        prompt: `Evaluate $\\int_{0}^{${b}} x\\,dx$.`,
        answer: String(area),
        acceptableAnswers: [String(area)],
        choices: makeChoices(rng, String(area), numericDistractors(area, [b * b, b, area + b, 0])),
        hint: "An antiderivative of $x$ is $x^2/2$. Evaluate from $0$ to the upper limit.",
        steps: [
          `An antiderivative is $\\dfrac{x^{2}}{2}$.`,
          `At $x = ${b}$ that equals $${area}$. The lower limit contributes $0$.`,
        ],
        diagram: region,
        graphPreset: { f: "x" },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${b}^2/2`),
        {
          id: "integral-forgot-divisor",
          answer: String(b * b),
          diagnosis:
            "The power rule for integrals divides by the new exponent. Squaring the upper limit without dividing by $2$ leaves the antiderivative unfinished.",
        },
      ],
    );
  }

  function uSubLinear(rng: Rng): ProblemDraft {
    const b = pick(rng, [2, 3, 4]);
    const upper = b * b + 1;
    const numer = upper * upper - 1;
    const answer = numer % 2 === 0 ? String(numer / 2) : formatFrac(numer, 2);
    const upperOnly = formatFrac(upper * upper, 2);
    const atBound = 2 * b * upper;
    const region: IntegralAreaSpec = {
      kind: "integral-area",
      from: 0,
      to: b,
      power: 1,
      coeff: 2,
    };
    return attachMentor(
      "u-sub-linear",
      {
        prompt: `Evaluate $\\int_{0}^{${b}} 2x(x^{2}+1)\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [upperOnly, String(atBound), String(b * b), String(upper)]),
        hint: "Let $u = x^2 + 1$. Then $du = 2x\\,dx$, and the limits change with $u$.",
        steps: [
          `Let $u = x^{2} + 1$. Then $du = 2x\\,dx$.`,
          `The bounds $x = 0$ and $x = ${b}$ become $u = 1$ and $u = ${upper}$.`,
          `$\\dfrac{1}{2}(${upper})^{2} - \\dfrac{1}{2} = ${answer}$.`,
        ],
        diagram: region,
        graphPreset: { f: "2*x*(x^2+1)" },
      },
      [
        {
          id: "u-sub-forgot-lower",
          answer: upperOnly,
          diagnosis: `That evaluates the antiderivative at the upper limit only. Subtract the antiderivative evaluated at the lower bound $u = 1$ as well.`,
        },
        {
          id: "u-sub-evaluated-integrand",
          answer: String(atBound),
          diagnosis: `That evaluates the integrand itself at the upper bound instead of integrating. Apply $u = x^2 + 1$, take the antiderivative, and subtract the bounds.`,
        },
      ],
    );
  }

  function integralMastery(rng: Rng): ProblemDraft {
    if (rng() >= 0.5) return uSubLinear(rng);
    const n = randInt(rng, 1, 3);
    const b = randInt(rng, 2, 4);
    const coeff = n + 1;
    const upper = intPow(b, n + 1);
    const answer = upper - 1;
    const monomial = n === 1 ? `${coeff}x` : `${coeff}x^{${n}}`;
    const region: IntegralAreaSpec = {
      kind: "integral-area",
      from: 1,
      to: b,
      power: n,
      coeff,
    };
    return attachMentor(
      "definite-power-bounds",
      {
        prompt: `Evaluate $\\int_{1}^{${b}} ${monomial}\\,dx$.`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), numericDistractors(answer, [upper, 1, b, answer + b])),
        hint: "With leading coefficient $n + 1$, an antiderivative is $x^{n+1}$. Subtract the value at the lower limit.",
        steps: [
          `An antiderivative is $x^{${n + 1}}$.`,
          `$${b}^{${n + 1}} - 1^{${n + 1}} = ${upper} - 1 = ${answer}$.`,
        ],
        diagram: region,
        graphPreset: { f: formatPoly([coeff, ...Array(n).fill(0)]) },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${b}^${n + 1}-1`),
        {
          id: "integral-upper-only",
          answer: String(upper),
          diagnosis:
            "That is the antiderivative at the upper limit only. A definite integral subtracts the value at the lower limit, which is $1$.",
        },
      ],
    );
  }

  return {
    "polynomial-operations": (rng, difficulty) => {
      if (difficulty === 1) return polynomialWarmup(rng);
      if (difficulty === 3) return polynomialMastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const a2 = randInt(rng, 1, 4);
        const b2 = randInt(rng, 1, 4);
        const a1 = randInt(rng, 1, 6);
        let b1 = randInt(rng, -5, 5);
        if (a1 + b1 === 0) b1 += b1 >= 0 ? 1 : -1;
        const a0 = randInt(rng, 1, 7);
        let b0 = randInt(rng, -6, 6);
        if (a0 + b0 === 0) b0 += b0 >= 0 ? 1 : -1;
        const sum = [a2 + b2, a1 + b1, a0 + b0];
        const answer = formatPoly(sum);
        const left = formatPoly([a2, a1, a0]);
        const right = formatPoly([b2, b1, b0]);
        return attachMentor(
          "poly-add",
          {
            prompt: `Add $(${left}) + (${right})$.`,
            answer,
            acceptableAnswers: [answer.replace(/\s+/g, "")],
            choices: makeChoices(rng, answer, polyDistractors(sum)),
            hint: "Add the coefficients of matching powers. Leave unlike powers as they are.",
            steps: [
              `$x^2$ terms: $${a2} + ${b2} = ${a2 + b2}$.`,
              `$x$ terms: $${a1} + (${b1}) = ${a1 + b1}$. Constants: $${a0} + (${b0}) = ${a0 + b0}$.`,
              `The sum is $${answer}$.`,
            ],
          },
          [
            {
              id: "poly-added-exponents",
              answer: formatPoly([a2 + b2 + 1, a1 + b1, a0 + b0]),
              diagnosis:
                "Like terms add their coefficients. The powers themselves stay put, so the $x^2$ exponent does not increase.",
            },
          ],
        );
      }
      if (mode === 1) {
        const p = randInt(rng, 1, 6);
        const q = randInt(rng, -6, 6);
        const safeQ = q === 0 ? 2 : q;
        const coeffs = [1, p + safeQ, p * safeQ];
        const answer = formatPoly(coeffs);
        const expr = `${binom(p)}${binom(safeQ)}`;
        return attachMentor(
          "poly-expand",
          {
            prompt: `Expand $${expr}$.`,
            answer,
            acceptableAnswers: [answer.replace(/\s+/g, "")],
            choices: makeChoices(rng, answer, polyDistractors(coeffs)),
            hint: "Distribute each term of the first binomial across the second, then combine like powers.",
            steps: [
              `The product of the first terms is $x^2$.`,
              `The cross terms add to $${p + safeQ}x$, and the constants multiply to $${p * safeQ}$.`,
              `So $${expr} = ${answer}$.`,
            ],
            formatConstraint: "expanded-polynomial",
          },
          [
            {
              id: "left-unexpanded",
              answer: expr,
              diagnosis:
                "That product is still unexpanded. Distribute each factor and combine like powers.",
            },
            {
              id: "poly-added-constants",
              answer: formatPoly([1, p + safeQ, p + safeQ]),
              diagnosis:
                "The constant term is the product of the two constants, not their sum. The middle term is the one that adds.",
            },
          ],
        );
      }
      const n = randInt(rng, 2, 9);
      const answer = orderedFactors(-n, n);
      const wrongSquare = `${binom(-n)}${binom(-n)}`;
      const wrongSum = `${binom(-n)}${binom(n + 1)}`;
      const wrongSign = `${binom(n)}${binom(n)}`;
      const unfactored = `x^2 - ${n * n}`;
      return attachMentor(
        "poly-difference-of-squares",
        {
          prompt: `Factor $x^2 - ${n * n}$.`,
          answer,
          acceptableAnswers: [orderedFactors(n, -n), answer.replace(/\s+/g, "")],
          choices: makeChoices(rng, answer, [wrongSquare, wrongSum, wrongSign, orderedFactors(-n, n + 2)]),
          hint: "A difference of squares $x^2 - n^2$ factors as $(x - n)(x + n)$.",
          steps: [
            `$${n * n} = ${n}^2$.`,
            `$x^2 - ${n}^2 = (x - ${n})(x + ${n})$.`,
          ],
          formatConstraint: "factored-product",
        },
        [
          {
            id: "left-unfactored",
            answer: unfactored,
            diagnosis: `That is still $${unfactored}$. Factor it into a product of factors.`,
          },
          {
            id: "poly-same-sign-factors",
            answer: wrongSquare,
            diagnosis:
              "Both binomials were given the same sign. A difference of squares needs one sum and one difference so the middle terms cancel.",
          },
        ],
      );
    },

    "quadratic-formula": (rng, difficulty) => {
      if (difficulty === 1) return quadraticWarmup(rng);
      if (difficulty === 3) return quadraticMastery(rng);
      const p = randInt(rng, -5, 6);
      const q = randInt(rng, -5, 6);
      const b = -(p + q);
      const c = p * q;
      const disc = b * b - 4 * c;
      const expr = formatPoly([1, b, c]);
      const vertexX = -b / 2;
      const parabola: ParabolaSpec = {
        kind: "parabola",
        a: 1,
        b,
        c,
        roots: p === q ? [p] : [Math.min(p, q), Math.max(p, q)],
        vertexX,
        vertexY: vertexX * vertexX + b * vertexX + c,
        showLabels: false,
      };
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const added = b * b + 4 * c;
        return attachMentor(
          "quadratic-discriminant",
          {
            prompt: `Find the discriminant of $${expr} = 0$.`,
            answer: String(disc),
            acceptableAnswers: [String(disc)],
            choices: makeChoices(rng, String(disc), numericDistractors(disc, [added, b * b, c, Math.abs(b)])),
            hint: "The discriminant is $b^2 - 4ac$.",
            steps: [
              `Here $a = 1$, $b = ${b}$, and $c = ${c}$.`,
              `$b^2 - 4ac = ${b * b} - 4 \\cdot ${c} = ${disc}$.`,
            ],
            diagram: parabola,
            graphPreset: { f: expr },
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`(${b})^2-4*(${c})`),
            {
              id: "discriminant-sign",
              answer: String(added),
              diagnosis:
                "The discriminant subtracts $4ac$. Adding $4ac$ to $b^2$ counts the roots incorrectly.",
            },
          ],
        );
      }
      if (mode === 1) {
        const larger = Math.max(p, q);
        const smaller = Math.min(p, q);
        return attachMentor(
          "quadratic-larger-root",
          {
            prompt: `What is the larger real solution of $${expr} = 0$?`,
            answer: String(larger),
            acceptableAnswers: [String(larger), `x = ${larger}`],
            choices: makeChoices(
              rng,
              String(larger),
              numericDistractors(larger, [smaller, p + q, c, -b]),
            ),
            hint: "The solutions are the numbers that add to $-b$ and multiply to $c$. Take the larger one.",
            steps: [
              `The roots are $${p}$ and $${q}$.`,
              `The larger root is $${larger}$.`,
            ],
            diagram: parabola,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`(-(${b})+sqrt(${disc}))/2`),
            {
              id: "quadratic-smaller-root",
              answer: String(smaller),
              diagnosis:
                "That is the smaller root. The larger solution is the one farther to the right on the number line.",
            },
          ],
        );
      }
      return attachMentor(
        "quadratic-product",
        {
          prompt: `The equation $${expr} = 0$ has real solutions. What is their product?`,
          answer: String(c),
          acceptableAnswers: [String(c)],
          choices: makeChoices(rng, String(c), numericDistractors(c, [p + q, disc, -b, Math.max(p, q)])),
          hint: "For $x^2 + bx + c = 0$, the product of the solutions is the constant term $c$.",
          steps: [
            `The solutions are $${p}$ and $${q}$.`,
            `Their product is $${p} \\cdot ${q} = ${c}$.`,
          ],
          diagram: parabola,
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`(${p})*(${q})`),
          {
            id: "quadratic-sum-for-product",
            answer: String(p + q),
            diagnosis:
              "That sum is $-b$, the sum of the roots. The product of the roots is the constant term.",
          },
        ],
      );
    },

    "rational-radical-expressions": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["rational-radical-expressions"].warmup(rng);
      if (difficulty === 3) return upperRamps["rational-radical-expressions"].mastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const k = randInt(rng, 2, 6);
        const n = pick(rng, [2, 3, 5, 6, 7, 10]);
        const inside = k * k * n;
        const answer = `${k}√${n}`;
        const distractors = [`${k * k}√${n}`, `${k}√${n + 1}`, `√${k * n}`, n === k ? `${k}√${n + 2}` : `${n}√${k}`]
          .filter((item) => item !== answer);
        return attachMentor(
          "radical-simplify",
          {
            prompt: `Simplify $\\sqrt{${inside}}$. Write the exact radical in simplest form.`,
            answer,
            acceptableAnswers: [answer, `${k}*sqrt(${n})`, `${k}sqrt(${n})`],
            choices: makeChoices(rng, answer, distractors),
            hint: "Factor out the largest perfect square hiding inside the root.",
            steps: [
              `$${inside} = ${k * k} \\cdot ${n}$, and $${k * k}$ is a perfect square.`,
              `$\\sqrt{${inside}} = ${k}\\sqrt{${n}}$.`,
            ],
            formatConstraint: "simplified-radical",
          },
          [
            {
              id: "radical-left-unsimplified",
              answer: `√${inside}`,
              diagnosis:
                "A perfect-square factor is still inside the radical. Simplest form moves that square outside and leaves a square-free number under the root.",
            },
            {
              id: "radical-left-square-outside",
              answer: `${k * k}√${n}`,
              diagnosis:
                "That coefficient is the perfect square itself. Simplest form uses the square root of that square as the number outside, and keeps the square-free factor under the radical.",
            },
          ],
        );
      }
      if (mode === 1) {
        const p = randInt(rng, 2, 8);
        const answer = `x + ${p}`;
        return attachMentor(
          "rational-cancel",
          {
            prompt: `Simplify $\\dfrac{x^2 - ${p * p}}{x - ${p}}$ for $x \\neq ${p}$.`,
            answer,
            acceptableAnswers: [answer, `x+${p}`],
            choices: makeChoices(rng, answer, [`x - ${p}`, `x + ${p * p}`, `${p}x`, `x^2 + ${p}`]),
            formatConstraint: "canceled-quotient",
            hint: "Factor the numerator as a difference of squares, then cancel the shared factor.",
            steps: [
              `$x^2 - ${p * p} = (x - ${p})(x + ${p})$.`,
              `Cancel $x - ${p}$. The simplified expression is $${answer}$.`,
            ],
          },
          [
            {
              id: "rational-sign-after-cancel",
              answer: `x - ${p}`,
              diagnosis:
                "After canceling $x - p$, the remaining binomial is $x + p$. The minus sign belonged to the canceled factor.",
            },
            {
              id: "rational-left-uncanceled",
              answer: `(x^2 - ${p * p})/(x - ${p})`,
              diagnosis: `The shared factor $x - ${p}$ still needs to be canceled in the quotient, and drop any denominator of $1$.`,
            },
          ],
        );
      }
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 2, 6);
      const c = randInt(rng, 2, 5);
      const answer = String(a * c);
      return attachMentor(
        "rational-product",
        {
          prompt: `Simplify $\\dfrac{${a}x}{${b}} \\cdot \\dfrac{${b * c}}{x}$ for $x \\neq 0$.`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, numericDistractors(a * c, [a, c, a + c, b * c])),
          formatConstraint: "canceled-quotient",
          hint: "Cancel the shared factors of $x$ and the denominator before multiplying what remains.",
          steps: [
            `The $x$ factors cancel, and $${b}$ cancels as well.`,
            `What remains is $${a} \\cdot ${c} = ${a * c}$.`,
          ],
        },
        [
          {
            id: "rational-forgot-second-factor",
            answer: String(a),
            diagnosis:
              "The $x$ and the shared denominator cancel, but the remaining numerator factor still multiplies the other numerator.",
          },
          {
            id: "rational-left-uncanceled",
            answer: `(${a}x/${b})*(${b * c}/x)`,
            diagnosis: `The shared factors of $x$ and $${b}$ still need to cancel down to a single simplified integer, with no denominator remaining.`,
          },
        ],
      );
    },

    "exponentials-logarithms": (rng, difficulty) => {
      if (difficulty === 1) return expWarmup(rng);
      if (difficulty === 3) return expMastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const coeff = randInt(rng, 2, 5);
        const exp = randInt(rng, 2, 6);
        const power = intPow(2, exp);
        const answer = coeff * power;
        return attachMentor(
          "exp-evaluate",
          {
            prompt: `Evaluate $${coeff} \\cdot 2^{${exp}}$.`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(rng, String(answer), numericDistractors(answer, [coeff * exp, power, coeff + power, exp])),
            hint: "Evaluate the power of $2$ first, then multiply by the coefficient.",
            steps: [
              `$2^{${exp}} = ${power}$.`,
              `$${coeff} \\cdot ${power} = ${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${coeff}*2^${exp}`),
            {
              id: "exp-multiplied-exponent",
              answer: String(coeff * exp),
              diagnosis:
                "The exponent says how many times to multiply the base by itself. It is not a factor you multiply by the coefficient directly.",
            },
          ],
        );
      }
      if (mode === 1) {
        const exp = randInt(rng, 2, 8);
        const value = intPow(2, exp);
        return attachMentor(
          "log-base-2",
          {
            prompt: `Evaluate $\\log_2 ${value}$.`,
            answer: String(exp),
            acceptableAnswers: [String(exp)],
            choices: makeChoices(rng, String(exp), numericDistractors(exp, [value, exp + 1, exp - 1, 2])),
            hint: "Ask which power of $2$ equals the argument.",
            steps: [
              `$2^{${exp}} = ${value}$.`,
              `So $\\log_2 ${value} = ${exp}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`ln(${value})/ln(2)`),
            {
              id: "log-returned-argument",
              answer: String(value),
              diagnosis:
                "A logarithm returns the exponent, not the original number. $\\log_2$ of a power of $2$ is that power.",
            },
          ],
        );
      }
      const exp = randInt(rng, 3, 7);
      const value = intPow(2, exp);
      return attachMentor(
        "exp-solve",
        {
          prompt: `Solve $2^{x} = ${value}$.`,
          answer: String(exp),
          acceptableAnswers: [String(exp), `x = ${exp}`],
          choices: makeChoices(rng, String(exp), numericDistractors(exp, [value, exp * 2, exp + 1, 1])),
          hint: "Rewrite the right side as a power of $2$, then match the exponents.",
          steps: [
            `$${value} = 2^{${exp}}$.`,
            `The exponents match, so $x = ${exp}$.`,
          ],
          graphPreset: { f: "2^x" },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`ln(${value})/ln(2)`),
          {
            id: "exp-solved-as-half",
            answer: String(value),
            diagnosis:
              "The unknown is the exponent. Once both sides are powers of the same base, set the exponents equal.",
          },
        ],
      );
    },

    "complex-numbers": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["complex-numbers"].warmup(rng);
      if (difficulty === 3) return upperRamps["complex-numbers"].mastery(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) {
        const a = randInt(rng, 1, 5);
        const b = randInt(rng, 1, 5);
        const c = randInt(rng, 1, 4);
        const d = randInt(rng, 1, 4);
        const real = a * c - b * d;
        const imag = a * d + b * c;
        const forgot = a * c + b * d;
        const answer = complexText(real, imag);
        const wrongReal = complexText(forgot, imag);
        const wrongImag = complexText(real, a * d - b * c === imag ? imag + 1 : a * d - b * c);
        const swapped = complexText(imag, real);
        return attachMentor(
          "complex-multiply",
          {
            prompt: `Write $(${a} + ${b}i)(${c} + ${d}i)$ in the form $a + bi$.`,
            answer,
            acceptableAnswers: [answer.replace(/\s+/g, ""), `${real}+${imag}i`],
            choices: makeChoices(rng, answer, [wrongReal, wrongImag, swapped, complexText(real + 1, imag)]),
            hint: "Distribute, then replace $i^2$ with $-1$ before combining like parts.",
            steps: [
              `The real part is $${a} \\cdot ${c} - ${b} \\cdot ${d} = ${real}$.`,
              `The imaginary part is $${a} \\cdot ${d} + ${b} \\cdot ${c} = ${imag}$.`,
              `The product is $${answer}$.`,
            ],
            formatConstraint: "standard-complex",
          },
          [
            {
              id: "complex-forgot-i-squared",
              answer: wrongReal,
              diagnosis:
                "$i^2 = -1$, so the product of the two imaginary parts is subtracted from the real part. Adding it leaves $i^2$ untreated.",
            },
            {
              id: "complex-left-unsimplified",
              answer: `(${a} + ${b}i)(${c} + ${d}i)`,
              diagnosis:
                "That product is still unmultiplied or still has $i^2$ in it. Distribute the factors, replace $i^2$ with $-1$, and combine the real and imaginary parts.",
            },
          ],
        );
      }
      const a = randInt(rng, -6, 6);
      const b = avoidZero(rng, randInt, -6, 6);
      const c = randInt(rng, -6, 6);
      const d = avoidZero(rng, randInt, -6, 6);
      const real = a + c;
      const imag = b + d;
      const answer = complexText(real, imag);
      return attachMentor(
        "complex-add",
        {
          prompt: `Add $(${complexText(a, b)}) + (${complexText(c, d)})$.`,
          answer,
          acceptableAnswers: [answer.replace(/\s+/g, "")],
          choices: makeChoices(rng, answer, [
            complexText(a + d, b + c),
            complexText(real, b * d),
            complexText(a * c === real ? real + 1 : a * c, imag),
            complexText(real + 1, imag),
          ]),
          hint: "Add the real parts together, and add the imaginary parts together.",
          steps: [
            `Real parts: $${a} + (${c}) = ${real}$.`,
            `Imaginary parts: $${b} + (${d}) = ${imag}$.`,
            `The sum is $${answer}$.`,
          ],
          formatConstraint: "standard-complex",
        },
        [
          {
            id: "complex-crossed-parts",
            answer: complexText(a + d, b + c),
            diagnosis:
              "Real parts add only to real parts, and imaginary parts add only to imaginary parts. Crossing them mixes the two kinds of term.",
          },
          {
            id: "complex-subtracted-imaginary",
            answer: complexText(real, b - d),
            diagnosis:
              "Imaginary parts add, just like real parts. Subtracting the second imaginary part flips its sign and changes the sum.",
          },
          {
            id: "complex-left-unsimplified",
            answer: `(${complexText(a, b)}) + (${complexText(c, d)})`,
            diagnosis:
              "The real and imaginary parts are still split into separate terms. Combine the real parts and combine the imaginary parts into $a + bi$.",
          },
        ],
      );
    },

    "sequences-series": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["sequences-series"].warmup(rng);
      if (difficulty === 3) return upperRamps["sequences-series"].mastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const a = randInt(rng, 1, 8);
        const d = randInt(rng, 2, 6);
        const n = randInt(rng, 4, 8);
        const answer = a + (n - 1) * d;
        return attachMentor(
          "arithmetic-term",
          {
            prompt: `An arithmetic sequence starts at $${a}$ and adds $${d}$ each step. What is the $${n}$th term?`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(rng, String(answer), numericDistractors(answer, [a + n * d, a + d, n * d, a * n])),
            hint: "The $n$th term is $a + (n - 1)d$. The first term has had zero steps added yet.",
            steps: [
              `There are $${n - 1}$ steps after the first term.`,
              `$${a} + ${n - 1} \\cdot ${d} = ${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${a}+(${n}-1)*${d}`),
            {
              id: "arithmetic-counted-n-steps",
              answer: String(a + n * d),
              diagnosis:
                "The first term is term $1$, so you add the difference $n - 1$ times to reach term $n$, not $n$ times.",
            },
          ],
        );
      }
      if (mode === 1) {
        const a = pick(rng, [2, 3, 4, 5]);
        const r = pick(rng, [2, 3]);
        const n = randInt(rng, 3, 5);
        const answer = a * intPow(r, n - 1);
        return attachMentor(
          "geometric-term",
          {
            prompt: `A geometric sequence starts at $${a}$ and multiplies by $${r}$ each step. What is the $${n}$th term?`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(
              rng,
              String(answer),
              numericDistractors(answer, [a * intPow(r, n), a * r, a + (n - 1) * r, intPow(r, n)]),
            ),
            hint: "The $n$th term is $a \\cdot r^{n-1}$.",
            steps: [
              `Multiply by $${r}$ a total of $${n - 1}$ times.`,
              `$${a} \\cdot ${r}^{${n - 1}} = ${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${a}*${r}^(${n}-1)`),
            {
              id: "geometric-extra-factor",
              answer: String(a * intPow(r, n)),
              diagnosis:
                "Term $1$ is just the starting value. The ratio is applied $n - 1$ times to reach term $n$.",
            },
          ],
        );
      }
      const a = randInt(rng, 1, 6);
      const d = randInt(rng, 2, 5);
      const n = randInt(rng, 4, 8);
      const answer = (n * (2 * a + (n - 1) * d)) / 2;
      return attachMentor(
        "arithmetic-sum",
        {
          prompt: `An arithmetic series starts at $${a}$ with difference $${d}$. What is the sum of the first $${n}$ terms?`,
          answer: String(answer),
          acceptableAnswers: [String(answer)],
          choices: makeChoices(
            rng,
            String(answer),
            numericDistractors(answer, [a + (n - 1) * d, n * (a + d), n * a, answer + d]),
          ),
          hint: "Use $S_n = \\dfrac{n}{2}(2a + (n - 1)d)$.",
          steps: [
            `$2a + (n - 1)d = ${2 * a} + ${n - 1} \\cdot ${d} = ${2 * a + (n - 1) * d}$.`,
            `$S_{${n}} = \\dfrac{${n}}{2} \\cdot ${2 * a + (n - 1) * d} = ${answer}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${n}*(2*${a}+(${n}-1)*${d})/2`),
          {
            id: "series-last-term-only",
            answer: String(a + (n - 1) * d),
            diagnosis:
              "That is the last term, not the sum. The series formula averages the first and last terms, then multiplies by how many terms there are.",
          },
        ],
      );
    },

    "unit-circle-radians": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["unit-circle-radians"].warmup(rng);
      if (difficulty === 3) return upperRamps["unit-circle-radians"].mastery(rng);
      const angle = pick(rng, RADIANS);
      const circle: UnitCircleSpec = {
        kind: "unit-circle",
        degrees: angle.deg,
        showLabels: false,
      };
      if (rng() < 0.5) {
        const slipped = unreducedRadianSlip(angle.rad);
        return attachMentor(
          "degrees-to-radians",
          {
            prompt: `Convert $${angle.deg}^\\circ$ to radians. Write the exact value using $\\pi$, such as $\\pi/2$ or $2\\pi/3$.`,
            answer: angle.rad,
            acceptableAnswers: [angle.rad],
            choices: makeChoices(rng, angle.rad, poolExcept(angle.rad, RADIAN_POOL)),
            hint: "Multiply the degree measure by $\\pi / 180$ and simplify.",
            steps: [
              `$${angle.deg} \\cdot \\pi / 180$ simplifies in lowest terms.`,
              `The exact radian measure is $${angle.rad.replaceAll("pi", "\\pi")}$.`,
            ],
            formatConstraint: "exact-radian",
            diagram: circle,
          },
          [
            ...(slipped ? [slipped] : []),
            {
              id: "radians-used-degrees",
              answer: String(angle.deg),
              diagnosis:
                "That is still the degree measure. Write the angle as a reduced fraction of a half turn.",
            },
          ],
        );
      }
      const askSin = rng() < 0.5;
      const answer = askSin ? angle.sin : angle.cos;
      const name = askSin ? "\\sin" : "\\cos";
      const slipped = exactTrigSlip(answer);
      return attachMentor(
        askSin ? "unit-circle-sine" : "unit-circle-cosine",
        {
          prompt: `What is $${name}\\left(${angle.rad.replace("pi", "\\pi")}\\right)$? Use a simplified fraction or an exact radical such as $\\sqrt{2}/2$.`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, poolExcept(answer, TRIG_VALUE_POOL)),
          hint: "On the unit circle, sine is the vertical coordinate and cosine is the horizontal coordinate.",
            steps: [
              `$${angle.rad.replaceAll("pi", "\\pi")}$ corresponds to $${angle.deg}^\\circ$.`,
              `The ${askSin ? "vertical" : "horizontal"} coordinate is $${trigValueLatex(answer)}$.`,
            ],
            formatConstraint: "exact-trig",
            diagram: circle,
        },
        [
          ...(slipped
            ? [{ id: "trig-left-unsimplified", answer: slipped.answer, diagnosis: slipped.diagnosis }]
            : []),
          {
            id: "swapped-sin-cos",
            answer: askSin ? angle.cos : angle.sin,
            diagnosis: askSin
              ? "That is the cosine, the horizontal coordinate. Sine reads the vertical coordinate."
              : "That is the sine, the vertical coordinate. Cosine reads the horizontal coordinate.",
          },
          {
            id: "answered-with-degrees",
            answer: String(angle.deg),
            diagnosis: `That number is the angle in degrees. ${askSin ? "Sine" : "Cosine"} is a unit-circle coordinate between $-1$ and $1$, not the degree measure $${angle.deg}$.`,
          },
        ],
      );
    },

    "trig-identities-equations": (rng, difficulty) => {
      if (difficulty === 1) return tangentWarmup(rng);
      if (difficulty === 3) return cosineMastery(rng);
      const [opp, adj, hyp] = pick(rng, TRIPLES);
      const circle: UnitCircleSpec = {
        kind: "unit-circle",
        degrees: Math.round((Math.atan2(opp, adj) * 180) / Math.PI),
        sineLabel: formatFrac(opp, hyp),
        cosineLabel: formatFrac(adj, hyp),
        showLabels: true,
      };
      if (rng() < 0.5) {
        const answer = formatFrac(opp, adj);
        return attachMentor(
          "tangent-ratio",
          {
            prompt: `If $\\sin\\theta = ${formatFrac(opp, hyp)}$ and $\\cos\\theta = ${formatFrac(adj, hyp)}$, what is $\\tan\\theta$ as a simplified fraction?`,
            answer,
            acceptableAnswers: [answer, `${opp}/${adj}`],
            choices: makeChoices(
              rng,
              answer,
              fractionDistractors(formatFrac, opp, adj).concat([
                formatFrac(adj, opp),
                formatFrac(opp, hyp),
                formatFrac(adj, hyp),
              ]),
            ),
            hint: "Tangent is sine divided by cosine, which is opposite over adjacent.",
            steps: [
              `$\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}$.`,
              `$\\dfrac{${opp}/${hyp}}{${adj}/${hyp}} = \\dfrac{${opp}}{${adj}}$.`,
            ],
            formatConstraint: "simplified-fraction",
            diagram: circle,
          },
          [
            {
              id: "tangent-reciprocal",
              answer: formatFrac(adj, opp),
              diagnosis:
                "That ratio is adjacent over opposite, which is cotangent. Tangent is opposite over adjacent.",
            },
          ],
        );
      }
      const answer = formatFrac(2 * opp * adj, hyp * hyp);
      return attachMentor(
        "double-angle-sine",
        {
          prompt: `If $\\sin\\theta = ${formatFrac(opp, hyp)}$ and $\\cos\\theta = ${formatFrac(adj, hyp)}$, what is $\\sin 2\\theta$ as a simplified fraction?`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(
            rng,
            answer,
            fractionDistractors(formatFrac, 2 * opp * adj, hyp * hyp).concat([
              formatFrac(opp * adj, hyp * hyp),
              formatFrac(opp, adj),
              formatFrac(opp + adj, hyp),
            ]),
          ),
          hint: "Use $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$.",
          steps: [
            `$2 \\cdot \\dfrac{${opp}}{${hyp}} \\cdot \\dfrac{${adj}}{${hyp}} = \\dfrac{${2 * opp * adj}}{${hyp * hyp}}$.`,
            `The simplified value is $${answer}$.`,
          ],
          formatConstraint: "simplified-fraction",
          diagram: circle,
        },
        [
          {
            id: "double-angle-missed-two",
            answer: formatFrac(opp * adj, hyp * hyp),
            diagnosis:
              "The double-angle formula multiplies the sine and cosine and then multiplies by $2$. Leaving off the $2$ cuts the value in half.",
          },
        ],
      );
    },

    "function-composition-inverses": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["function-composition-inverses"].warmup(rng);
      if (difficulty === 3) return upperRamps["function-composition-inverses"].mastery(rng);
      const m = randInt(rng, 2, 5);
      const b = randInt(rng, 1, 7);
      const k = randInt(rng, 1, 5);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) {
        const constant = m * k + b;
        const answer = formatLinear(m, constant);
        return attachMentor(
          "compose-linear",
          {
            prompt: `Let $f(x) = ${formatLinear(m, b)}$ and $g(x) = x + ${k}$. Write $f(g(x))$ as an expression in $x$.`,
            answer,
            acceptableAnswers: [answer.replace(/\s+/g, ""), `y = ${answer}`],
            choices: makeChoices(rng, answer, [
              formatLinear(m, b),
              formatLinear(m, k),
              formatLinear(m + 1, constant),
              formatLinear(1, constant),
            ]),
            hint: "Replace the input of $f$ with the whole expression $g(x)$, then simplify.",
            steps: [
              `$f(g(x)) = ${m}(x + ${k}) + ${b}$.`,
              `$= ${m}x + ${m * k} + ${b} = ${answer}$.`,
            ],
          },
          [
            {
              id: "compose-forgot-slope",
              answer: formatLinear(m, b),
              diagnosis:
                "Composition has to send $g(x)$ through the slope of $f$. Leaving $f$ unchanged skips the inner function.",
            },
          ],
        );
      }
      const input = randInt(rng, 1, 6);
      const output = m * input + b;
      return attachMentor(
        "inverse-evaluate",
        {
          prompt: `Let $f(x) = ${formatLinear(m, b)}$. What is $f^{-1}(${output})$?`,
          answer: String(input),
          acceptableAnswers: [String(input)],
          choices: makeChoices(rng, String(input), numericDistractors(input, [output, m * output + b, output - b, input + m])),
          hint: `The inverse undoes $f$. Solve $${m}x + ${b} = ${output}$.`,
          steps: [
            `Solve $${m}x + ${b} = ${output}$.`,
            `$${m}x = ${output - b}$, so $x = ${input}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`(${output}-${b})/${m}`),
          {
            id: "inverse-applied-forward",
            answer: String(output),
            diagnosis:
              "That is $f$ applied again, not undone. The inverse solves $f(x)$ equal to the given output.",
          },
        ],
      );
    },

    "vectors-polar-intro": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["vectors-polar-intro"].warmup(rng);
      if (difficulty === 3) return upperRamps["vectors-polar-intro"].mastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const ax = avoidZero(rng, randInt, -5, 6);
        const ay = avoidZero(rng, randInt, -5, 6);
        const bx = avoidZero(rng, randInt, -5, 6);
        const by = avoidZero(rng, randInt, -5, 6);
        const dot = ax * bx + ay * by;
        const added = ax + ay + bx + by;
        const arrows: VectorSpec = {
          kind: "vector",
          u: ax,
          v: ay,
          u2: bx,
          v2: by,
          label: "u",
          label2: "v",
        };
        return attachMentor(
          "vector-dot",
          {
            prompt: `Find the dot product of $\\langle ${ax}, ${ay} \\rangle$ and $\\langle ${bx}, ${by} \\rangle$.`,
            answer: String(dot),
            acceptableAnswers: [String(dot)],
            choices: makeChoices(rng, String(dot), numericDistractors(dot, [added, ax * bx, ay * by, ax * by + ay * bx])),
            hint: "Multiply matching components, then add those two products.",
            steps: [
              `$${ax} \\cdot ${bx} = ${ax * bx}$ and $${ay} \\cdot ${by} = ${ay * by}$.`,
              `The dot product is $${ax * bx} + (${ay * by}) = ${dot}$.`,
            ],
            diagram: arrows,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`(${ax})*(${bx})+(${ay})*(${by})`),
            {
              id: "vector-added-components",
              answer: String(added),
              diagnosis:
                "Adding every component mixes the two vectors. The dot product multiplies matching components first, then adds those products.",
            },
          ],
        );
      }
      if (mode === 1) {
        const [a, b, c] = pick(rng, TRIPLES);
        const arrow: VectorSpec = { kind: "vector", u: a, v: b, label: "u" };
        return attachMentor(
          "vector-length",
          {
            prompt: `Find the length of $\\langle ${a}, ${b} \\rangle$.`,
            answer: String(c),
            acceptableAnswers: [String(c)],
            choices: makeChoices(rng, String(c), numericDistractors(c, [a + b, a * a + b * b, c + 1, a])),
            hint: "The length is $\\sqrt{u^2 + v^2}$.",
            steps: [
              `$${a}^2 + ${b}^2 = ${a * a + b * b}$.`,
              `$\\sqrt{${c * c}} = ${c}$.`,
            ],
            diagram: arrow,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`sqrt(${a}^2+${b}^2)`),
            {
              id: "vector-length-unsquared",
              answer: String(a + b),
              diagnosis:
                "Length uses the Pythagorean theorem: square the components, add, then take the square root. Adding the components skips that.",
            },
          ],
        );
      }
      const ax = randInt(rng, -4, 5);
      const ay = randInt(rng, -4, 5);
      const bx = randInt(rng, -4, 5);
      const by = randInt(rng, -4, 5);
      const x = ax + bx;
      const y = ay + by;
      const answer = pairText(x, y);
      const arrows: VectorSpec = {
        kind: "vector",
        u: ax,
        v: ay,
        u2: bx,
        v2: by,
        label: "u",
        label2: "v",
      };
      return attachMentor(
        "vector-add",
        {
          prompt: `Add $\\langle ${ax}, ${ay} \\rangle + \\langle ${bx}, ${by} \\rangle$. Write the result as an ordered pair $(x, y)$.`,
          answer,
          acceptableAnswers: [answer, pairText(x, y).replace(", ", ",")],
          choices: makeChoices(rng, answer, pairDistractors(x, y)),
          hint: "Add the first components together, and add the second components together.",
          steps: [
            `First component: $${ax} + (${bx}) = ${x}$.`,
            `Second component: $${ay} + (${by}) = ${y}$.`,
            `The sum is $${answer}$.`,
          ],
          diagram: arrows,
        },
        [
          {
            id: "vector-swapped-sum",
            answer: pairText(y, x),
            diagnosis:
              "Each component stays in its own place. The first slot of the sum is the sum of the first slots, not the second.",
          },
          {
            id: "vector-added-extra-one",
            answer: pairText(x + 1, y),
            diagnosis:
              "The components were added, and then $1$ was added to the first component. Vector addition stops once matching components are combined.",
          },
        ],
      );
    },

    "limits-continuity": (rng, difficulty) => {
      if (difficulty === 1) return limitWarmup(rng);
      if (difficulty === 3) return limitMastery(rng);
      if (rng() < 0.5) {
        const a = randInt(rng, 2, 7);
        const answer = 2 * a;
        return attachMentor(
          "limit-removable",
          {
            prompt: `Evaluate $\\lim_{x \\to ${a}} \\dfrac{x^2 - ${a * a}}{x - ${a}}$.`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(rng, String(answer), numericDistractors(answer, [a, a * a, 0, a + 1])),
            hint: "Factor the numerator as a difference of squares and cancel the shared factor before substituting.",
            steps: [
              `$x^2 - ${a * a} = (x - ${a})(x + ${a})$.`,
              `For $x \\neq ${a}$ the quotient equals $x + ${a}$.`,
              `The limit is $${a} + ${a} = ${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${a}+${a}`),
            {
              id: "limit-plugged-hole",
              answer: "0",
              diagnosis:
                "Substituting directly makes the denominator $0$. Cancel the shared factor first. The limit is the value of the simplified expression.",
            },
          ],
        );
      }
      const x0 = randInt(rng, 1, 5);
      const coeff = randInt(rng, 1, 4);
      const linear = randInt(rng, 1, 6);
      const answer = coeff * x0 * x0 + linear * x0;
      return attachMentor(
        "limit-polynomial",
        {
          prompt: `Evaluate $\\lim_{x \\to ${x0}} (${formatPoly([coeff, linear, 0])})$.`,
          answer: String(answer),
          acceptableAnswers: [String(answer)],
          choices: makeChoices(
            rng,
            String(answer),
            numericDistractors(answer, [coeff * x0 + linear, coeff * x0 * x0, linear * x0, answer + coeff]),
          ),
          hint: "A polynomial is continuous, so the limit equals the value at that input.",
          steps: [
            `Substitute $x = ${x0}$.`,
            `$${coeff} \\cdot ${x0}^2 + ${linear} \\cdot ${x0} = ${answer}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${coeff}*${x0}^2+${linear}*${x0}`),
          {
            id: "limit-dropped-square",
            answer: String(coeff * x0 + linear),
            diagnosis:
              "The $x^2$ term is the input squared, then multiplied by its coefficient. Dropping the square changes the value.",
          },
          {
            id: "limit-dropped-linear",
            answer: String(coeff * x0 * x0),
            diagnosis: `The linear term still contributes $${linear} \\times ${x0} = ${linear * x0}$. A polynomial limit includes every term, so dropping $${linear}x$ changes the value.`,
          },
        ],
      );
    },

    "derivatives-power-chain": (rng, difficulty) => {
      if (difficulty === 1) return derivativeWarmup(rng);
      if (difficulty === 3) return derivativeMastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const coeff = randInt(rng, 1, 5);
        const power = randInt(rng, 2, 5);
        const next = coeff * power;
        const coeffs = [next, ...Array(power - 1).fill(0)];
        const answer = formatPoly(coeffs);
        return attachMentor(
          "power-rule",
          {
            prompt: `Find $\\dfrac{d}{dx}\\left(${coeff === 1 ? "" : coeff}x^{${power}}\\right)$ as a monomial in $x$.`,
            answer,
            acceptableAnswers: [answer.replace(/\s+/g, "")],
            choices: makeChoices(rng, answer, polyDistractors(coeffs)),
            hint: "Multiply by the old exponent, then reduce the exponent by $1$.",
            steps: [
              `The exponent $${power}$ comes down as a coefficient.`,
              `$${coeff} \\cdot ${power} x^{${power - 1}} = ${answer}$.`,
            ],
            graphPreset: { f: formatPoly([coeff, ...Array(power).fill(0)]) },
          },
          [
            {
              id: "power-forgot-coefficient",
              answer: formatPoly([power, ...Array(power - 1).fill(0)]),
              diagnosis:
                "The power rule multiplies by both the original coefficient and the exponent. Using only the exponent drops the coefficient.",
            },
            {
              id: "power-kept-the-original",
              answer: formatPoly([coeff, ...Array(power).fill(0)]),
              diagnosis:
                "This is the original power, not its derivative. The power rule multiplies by the exponent and then lowers that exponent by $1$.",
            },
          ],
        );
      }
      if (mode === 1) {
        const coeff = randInt(rng, 1, 4);
        const power = randInt(rng, 2, 4);
        const at = randInt(rng, 1, 3);
        const derivCoeff = coeff * power;
        const answer = derivCoeff * intPow(at, power - 1);
        return attachMentor(
          "power-rule-at-point",
          {
            prompt: `If $f(x) = ${coeff === 1 ? "" : coeff}x^{${power}}$, what is $f'(${at})$?`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(
              rng,
              String(answer),
              numericDistractors(answer, [coeff * intPow(at, power), derivCoeff, power * intPow(at, power), answer + at]),
            ),
            hint: "Differentiate with the power rule, then substitute the given input.",
            steps: [
              `$f'(x) = ${derivCoeff}x^{${power - 1}}$.`,
              `$f'(${at}) = ${derivCoeff} \\cdot ${at}^{${power - 1}} = ${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${derivCoeff}*${at}^${power - 1}`),
            {
              id: "derivative-evaluated-original",
              answer: String(coeff * intPow(at, power)),
              diagnosis:
                "That is $f$ at the point, not $f'$. Differentiate first, then substitute.",
            },
            {
              id: "power-forgot-exponent-factor",
              answer: String(coeff * intPow(at, power - 1)),
              diagnosis: `The power rule multiplies by the old exponent $${power}$ before the input is substituted. Leaving that factor out changes the derivative at $${at}$.`,
            },
          ],
        );
      }
      const at = randInt(rng, 1, 4);
      const k = randInt(rng, 1, 5);
      const answer = 4 * at * (at * at + k);
      return attachMentor(
        "chain-rule-point",
        {
          prompt: `If $f(x) = (x^2 + ${k})^2$, what is $f'(${at})$?`,
          answer: String(answer),
          acceptableAnswers: [String(answer)],
          choices: makeChoices(
            rng,
            String(answer),
            numericDistractors(answer, [2 * (at * at + k), 4 * at, (at * at + k) * (at * at + k), answer + k]),
          ),
          hint: "The chain rule multiplies the derivative of the outside by the derivative of the inside.",
          steps: [
            `$f'(x) = 2(x^2 + ${k}) \\cdot 2x = 4x(x^2 + ${k})$.`,
            `$f'(${at}) = 4 \\cdot ${at} \\cdot ${at * at + k} = ${answer}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`4*${at}*${at * at + k}`),
          {
            id: "chain-forgot-inner",
            answer: String(2 * (at * at + k)),
            diagnosis:
              "The outside power contributes a factor of $2(x^2 + k)$, and the inside $x^2$ contributes another factor of $2x$. Both factors belong in the product.",
          },
        ],
      );
    },

    "derivative-applications": (rng, difficulty) => {
      if (difficulty === 1) return vertexWarmup(rng);
      if (difficulty === 3) return vertexMastery(rng);
      const s = pick(rng, [2, 4, 6, 8, 10]);
      const vertex = s / 2;
      if (rng() < 0.5) {
        const c = randInt(rng, 1, 8);
        const minimum: ParabolaSpec = {
          kind: "parabola",
          a: 1,
          b: -s,
          c,
          vertexX: vertex,
          vertexY: vertex * vertex - s * vertex + c,
          showLabels: false,
        };
        return attachMentor(
          "vertex-x",
          {
            prompt: `Find the $x$-coordinate of the minimum of $f(x) = x^2 - ${s}x + ${c}$.`,
            answer: String(vertex),
            acceptableAnswers: [String(vertex), `x = ${vertex}`],
            choices: makeChoices(rng, String(vertex), numericDistractors(vertex, [s, -vertex, vertex + c, 0])),
            hint: "Set $f'(x) = 0$. For $x^2 - sx + c$ the critical point is $s/2$.",
            steps: [
              `$f'(x) = 2x - ${s}$.`,
              `$2x - ${s} = 0$ gives $x = ${vertex}$.`,
            ],
            diagram: minimum,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${s}/2`),
            {
              id: "vertex-used-linear-coeff",
              answer: String(s),
              diagnosis:
                "The linear coefficient is not the vertex. Set the derivative $f'(x)$ equal to zero and halve the linear coefficient.",
            },
          ],
        );
      }
      const value = (s * s) / 4;
      const maximum: ParabolaSpec = {
        kind: "parabola",
        a: -1,
        b: s,
        c: 0,
        roots: [0, s],
        vertexX: vertex,
        vertexY: value,
        showLabels: false,
      };
      return attachMentor(
        "vertex-max-value",
        {
          prompt: `Find the maximum value of $f(x) = -x^2 + ${s}x$.`,
          answer: String(value),
          acceptableAnswers: [String(value)],
          choices: makeChoices(rng, String(value), numericDistractors(value, [vertex, s, value + vertex, 0])),
          hint: "The maximum sits where $f'(x) = 0$. Evaluate $f$ there. The $x$-coordinate is not the maximum value.",
          steps: [
            `$f'(x) = -2x + ${s} = 0$ gives $x = ${vertex}$.`,
            `$f(${vertex}) = -(${vertex})^2 + ${s} \\cdot ${vertex} = ${value}$.`,
          ],
          diagram: maximum,
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${s}^2/4`),
          {
            id: "reported-critical-x",
            answer: String(vertex),
            diagnosis:
              "That is where the maximum happens, not the maximum value. Substitute that input back into $f$.",
          },
          {
            id: "vertex-squared-without-dividing",
            answer: String(s * s),
            diagnosis:
              "Squaring the linear coefficient alone skips the division step. Evaluate $f$ at the critical point rather than squaring the linear coefficient directly.",
          },
        ],
      );
    },

    "definite-integrals": (rng, difficulty) => {
      if (difficulty === 1) return integralWarmup(rng);
      if (difficulty === 3) return integralMastery(rng);
      const item = pick(rng, INTEGRALS);
      const area = (item.coeff * intPow(item.b, item.n + 1)) / (item.n + 1);
      const monomial = item.n === 1
        ? `${item.coeff === 1 ? "" : item.coeff}x`
        : `${item.coeff === 1 ? "" : item.coeff}x^{${item.n}}`;
      const forgotDivide = item.coeff * intPow(item.b, item.n + 1);
      const region: IntegralAreaSpec = {
        kind: "integral-area",
        from: 0,
        to: item.b,
        power: item.n,
        coeff: item.coeff,
      };
      return attachMentor(
        "definite-power",
        {
          prompt: `Evaluate $\\int_{0}^{${item.b}} ${monomial}\\,dx$.`,
          answer: String(area),
          acceptableAnswers: [String(area)],
          choices: makeChoices(
            rng,
            String(area),
            numericDistractors(area, [forgotDivide, item.coeff * intPow(item.b, item.n), item.b, area + item.coeff]),
          ),
          hint: "An antiderivative of $x^n$ is $x^{n+1}/(n+1)$. Evaluate from $0$ to the upper limit.",
          steps: [
            `An antiderivative is $${item.coeff === 1 ? "" : item.coeff}\\dfrac{x^{${item.n + 1}}}{${item.n + 1}}$.`,
            `At the upper limit that equals $${area}$. The lower limit contributes $0$.`,
          ],
          diagram: region,
          graphPreset: { f: formatPoly([item.coeff, ...Array(item.n).fill(0)]) },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(
            `${item.coeff === 1 ? "" : `${item.coeff}*`}${item.b}^${item.n + 1}/${item.n + 1}`,
          ),
          {
            id: "integral-forgot-divisor",
            answer: String(forgotDivide),
            diagnosis:
              "The power rule for integrals divides by the new exponent. Raising the upper limit to that power without dividing leaves the antiderivative unfinished.",
          },
        ],
      );
    },

    "matrix-operations": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["matrix-operations"].warmup(rng);
      if (difficulty === 3) return upperRamps["matrix-operations"].mastery(rng);
      const mode = randInt(rng, 0, 1);
      const a = randInt(rng, 1, 5);
      const b = randInt(rng, 0, 5);
      const c = randInt(rng, 0, 5);
      const d = randInt(rng, 1, 5);
      const e = randInt(rng, 1, 5);
      const f = randInt(rng, 0, 5);
      const g = randInt(rng, 0, 5);
      const h = randInt(rng, 1, 5);
      if (mode === 0) {
        const entries = {
          "11": a * e + b * g,
          "12": a * f + b * h,
          "21": c * e + d * g,
          "22": c * f + d * h,
        };
        const key = pick(rng, ["11", "12", "21", "22"] as const);
        const answer = entries[key];
        const dropped = key === "11" ? a * e : key === "12" ? a * f : key === "21" ? c * e : c * f;
        const label = key === "11" ? "(1,1)" : key === "12" ? "(1,2)" : key === "21" ? "(2,1)" : "(2,2)";
        return attachMentor(
          "matrix-product-entry",
          {
            prompt: `Find the $${label}$ entry of $${pmatrix(a, b, c, d)}${pmatrix(e, f, g, h)}$.`,
            answer: String(answer),
            acceptableAnswers: [String(answer)],
            choices: makeChoices(rng, String(answer), numericDistractors(answer, [dropped, entries["11"] + 1, a + b + e + g, answer + d])),
            hint: "The entry in row $i$ and column $j$ is the dot product of row $i$ of the first matrix with column $j$ of the second.",
            steps: [
              `Pair the matching row and column.`,
              `Their dot product is $${answer}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(
              key === "11"
                ? `${a}*${e}+${b}*${g}`
                : key === "12"
                  ? `${a}*${f}+${b}*${h}`
                  : key === "21"
                    ? `${c}*${e}+${d}*${g}`
                    : `${c}*${f}+${d}*${h}`,
            ),
            {
              id: "matrix-single-product",
              answer: String(dropped),
              diagnosis:
                "A matrix product entry is a dot product of two numbers from the row with two numbers from the column. One product leaves out the second pair.",
            },
            {
              id: "matrix-entry-off-by-one",
              answer: String(answer + 1),
              diagnosis:
                "An extra unit was added onto the row-column dot product. The entry is just the sum of the two paired products.",
            },
          ],
        );
      }
      const sum12 = b + f;
      return attachMentor(
        "matrix-add-entry",
        {
          prompt: `Find the $(1,2)$ entry of $${pmatrix(a, b, c, d)}+${pmatrix(e, f, g, h)}$.`,
          answer: String(sum12),
          acceptableAnswers: [String(sum12)],
          choices: makeChoices(rng, String(sum12), numericDistractors(sum12, [b * f, a + e, d + h, b + h])),
          hint: "Matrix addition adds entries that sit in the same position.",
          steps: [
            `The $(1,2)$ entries are $${b}$ and $${f}$.`,
            `$${b} + ${f} = ${sum12}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${b}+${f}`),
          {
            id: "matrix-multiplied-instead",
            answer: String(b * f),
            diagnosis:
              "Addition does not multiply entries. Add the matching top-right entries from the two matrices instead.",
          },
          {
            id: "matrix-added-an-extra-one",
            answer: String(sum12 + 1),
            diagnosis:
              "An extra unit was added onto the sum of the matching top-right entries. Matrix addition combines only those two entries.",
          },
        ],
      );
    },

    "determinants-inverses": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["determinants-inverses"].warmup(rng);
      if (difficulty === 3) return upperRamps["determinants-inverses"].mastery(rng);
      if (rng() < 0.55) {
        const a = randInt(rng, 1, 6);
        const b = randInt(rng, 0, 5);
        const c = randInt(rng, 0, 5);
        const d = randInt(rng, 1, 6);
        const det = a * d - b * c;
        const plus = a * d + b * c;
        return attachMentor(
          "determinant-2x2",
          {
            prompt: `Find the determinant of $${pmatrix(a, b, c, d)}$.`,
            answer: String(det),
            acceptableAnswers: [String(det)],
            choices: makeChoices(rng, String(det), numericDistractors(det, [plus, a * c - b * d, a + d, a * d])),
            hint: "For $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$, the determinant is $ad - bc$.",
            steps: [
              `$ad = ${a} \\cdot ${d} = ${a * d}$.`,
              `$bc = ${b} \\cdot ${c} = ${b * c}$.`,
              `$ad - bc = ${det}$.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${a}*${d}-${b}*${c}`),
            {
              id: "determinant-added",
              answer: String(plus),
              diagnosis:
                "The off-diagonal product is subtracted, not added. The determinant is $ad - bc$.",
            },
            {
              id: "determinant-off-by-one",
              answer: String(det + 1),
              diagnosis:
                "The products $ad$ and $bc$ were combined and then shifted upward by one. The determinant is exactly $ad - bc$.",
            },
          ],
        );
      }
      const [a, b, c, d] = pick(rng, UNIMODULAR);
      const det = a * d - b * c;
      const slot = pick(rng, ["11", "12", "21", "22"] as const);
      const inv = {
        "11": d / det,
        "12": -b / det,
        "21": -c / det,
        "22": a / det,
      };
      const value = inv[slot];
      const label = slot === "11" ? "(1,1)" : slot === "12" ? "(1,2)" : slot === "21" ? "(2,1)" : "(2,2)";
      const answer = Number.isInteger(value) ? String(value) : formatFrac(Math.round(value * det), det);
      const numericAnswer = Number.isInteger(value) ? value : Number.NaN;
      const distractorNums = Number.isInteger(value)
        ? numericDistractors(value, [a, b, c, d, -value, value + 1])
        : [formatFrac(a, det), formatFrac(b, det), formatFrac(c, det)].filter((item) => item !== answer);
      return attachMentor(
        "inverse-entry",
        {
          prompt: `The matrix $${pmatrix(a, b, c, d)}$ has determinant $${det}$. What is the $${label}$ entry of its inverse?`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, distractorNums),
          hint: "Swap the diagonal entries, change the signs of the off-diagonal entries, then divide by the determinant.",
          steps: [
            `The inverse is $\\dfrac{1}{${det}}$ times $\\begin{pmatrix} ${d} & ${-b} \\\\ ${-c} & ${a} \\end{pmatrix}$.`,
            `The $${label}$ entry is $${answer}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${value}/${det}`),
          {
            id: "inverse-forgot-sign",
            answer: Number.isInteger(numericAnswer) ? String(Math.abs(numericAnswer)) : String(a),
            diagnosis:
              "The off-diagonal entries of a square inverse matrix change sign. Swap the diagonal entries, negate the off-diagonal entries, and divide by the determinant.",
          },
          {
            id: "inverse-off-by-one",
            answer: Number.isInteger(value) ? String(value + 1) : formatFrac(Math.round(value * det) + det, det),
            diagnosis:
              "That entry is one larger than the inverse entry. Swap the diagonal entries, negate the off-diagonal entries, and divide by the determinant.",
          },
        ],
      );
    },

    "eigenvalues-transformations": (rng, difficulty) => {
      if (difficulty === 1) return upperRamps["eigenvalues-transformations"].warmup(rng);
      if (difficulty === 3) return upperRamps["eigenvalues-transformations"].mastery(rng);
      const mode = randInt(rng, 0, 2);
      if (mode === 0) {
        const small = randInt(rng, 1, 5);
        const large = small + randInt(rng, 1, 5);
        const off = randInt(rng, 1, 6);
        const axes: VectorSpec = {
          kind: "vector",
          u: small,
          v: 0,
          u2: 0,
          v2: large,
          label: "λ₁",
          label2: "λ₂",
        };
        return attachMentor(
          "triangular-eigenvalue",
          {
            prompt: `What is the larger eigenvalue of $${pmatrix(small, off, 0, large)}$?`,
            answer: String(large),
            acceptableAnswers: [String(large)],
            choices: makeChoices(rng, String(large), numericDistractors(large, [small, small + large, off, large - small])),
            hint: "The eigenvalues of a triangular matrix are the diagonal entries.",
            steps: [
              `The matrix is upper triangular, so the eigenvalues are $${small}$ and $${large}$.`,
              `The larger eigenvalue is $${large}$.`,
            ],
            diagram: axes,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${large}+0`),
            {
              id: "eigenvalue-off-diagonal",
              answer: String(off),
              diagnosis:
                "The off-diagonal entry is not an eigenvalue of a triangular matrix. The eigenvalues are the diagonal entries.",
            },
            {
              id: "eigenvalue-smaller-diagonal",
              answer: String(small),
              diagnosis:
                "That is the smaller diagonal entry. A triangular matrix has both diagonal entries as eigenvalues, and this question asks for the larger one.",
            },
          ],
        );
      }
      if (mode === 1) {
        const p = randInt(rng, 1, 6);
        const q = randInt(rng, 1, 6);
        const trace = p + q;
        const axes: VectorSpec = {
          kind: "vector",
          u: p,
          v: 0,
          u2: 0,
          v2: q,
          label: "λ₁",
          label2: "λ₂",
        };
        return attachMentor(
          "eigenvalue-trace",
          {
            prompt: `A $2 \\times 2$ matrix has eigenvalues $${p}$ and $${q}$. What is their sum, the trace?`,
            answer: String(trace),
            acceptableAnswers: [String(trace)],
            choices: makeChoices(rng, String(trace), numericDistractors(trace, [p * q, p, q, Math.abs(p - q)])),
            hint: "The trace equals the sum of the eigenvalues. Their product is the determinant.",
            steps: [
              `The trace of a matrix equals the sum of its eigenvalues.`,
              `$${p} + ${q} = ${trace}$.`,
            ],
            diagram: axes,
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${p}+${q}`),
            {
              id: "trace-used-product",
              answer: String(p * q),
              diagnosis:
                "The product of the eigenvalues is the determinant. The trace is their sum.",
            },
            {
              id: "trace-used-difference",
              answer: String(Math.abs(p - q)),
              diagnosis:
                "Subtracting the eigenvalues gives their difference, not the trace. The trace is the sum of the eigenvalues.",
            },
          ],
        );
      }
      const kx = randInt(rng, 1, 6);
      const ky = randInt(rng, 1, 6);
      const x = randInt(rng, 1, 3);
      const y = randInt(rng, 1, 3);
      const answer = pairText(kx * x, ky * y);
      const mapped: VectorSpec = {
        kind: "vector",
        u: x,
        v: y,
        u2: kx * x,
        v2: ky * y,
        label: "input",
        label2: "image",
      };
      return attachMentor(
        "diagonal-transform",
        {
          prompt: `Apply $${pmatrix(kx, 0, 0, ky)}$ to the point $(${x}, ${y})$. Write the image as an ordered pair.`,
          answer,
          acceptableAnswers: [answer, `(${kx * x},${ky * y})`],
          choices: makeChoices(rng, answer, pairDistractors(kx * x, ky * y)),
          hint: "A diagonal matrix scales the first coordinate by the first diagonal entry and the second coordinate by the second.",
          steps: [
            `The first coordinate becomes $${kx} \\cdot ${x} = ${kx * x}$.`,
            `The second coordinate becomes $${ky} \\cdot ${y} = ${ky * y}$.`,
            `The image is $${answer}$.`,
          ],
          diagram: mapped,
        },
        [
          {
            id: "transform-swapped-scales",
            answer: pairText(ky * x, kx * y),
            diagnosis:
              "Each diagonal entry scales its own axis. The first diagonal entry scales $x$, and the second scales $y$.",
          },
          {
            id: "transform-shifted-image",
            answer: pairText(kx * x, ky * y + 1),
            diagnosis:
              "The second coordinate was scaled and then increased by $1$. A diagonal matrix multiplies each coordinate and stops there.",
          },
        ],
      );
    },
  };
}

const DIFFERENCE_QUOTIENT_ASK =
  "simplify $\\dfrac{f(x+h) - f(x)}{h}$ for $h \\neq 0$, with no fraction remaining.";

const PLUGGED_H_ZERO: MistakePattern = {
  id: "plugged-h-equals-zero",
  answer: "0",
  diagnosis:
    "Plugging $h = 0$ into the difference quotient makes the denominator zero. Keep $h$ and cancel it after simplifying, since $h \\neq 0$.",
};

function shuffleDraft(rng: Rng, items: readonly string[]): string[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = current;
  }
  return arr;
}

/**
 * Forced family for derivatives: simplify the difference quotient and cancel h.
 * The first `rng()` call picks the family so a fresh twin changes the numbers.
 */
export function buildDifferenceQuotient(rng: Rng): ProblemDraft {
  const roll = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const linear = rng() < 0.5;
  const hint =
    "Expand $f(x+h)$, subtract $f(x)$, factor $h$ from the numerator, and cancel $h$. The quotient is defined because $h \\neq 0$.";

  if (linear) {
    const m = roll(2, 6);
    const b = roll(1, 8);
    const answer = String(m);
    const keptH = `${m}h`;
    const original = `${m}x + ${b}`;
    const mistakes: MistakePattern[] = [
      PLUGGED_H_ZERO,
      {
        id: "linear-kept-factor-h",
        answer: keptH,
        diagnosis: `The factor of $h$ was left on the constant. After subtracting $f(x)$, divide the numerator by $h$ so that factor cancels cleanly.`,
      },
      {
        id: "linear-reported-original",
        answer: original,
        diagnosis: `That is the original linear function $f(x)$, not the difference quotient. Subtract $f(x)$ from $f(x+h)$ and then divide by $h$.`,
      },
    ];
    return {
      patternId: "difference-quotient",
      formatConstraint: "canceled-quotient",
      prompt: `If $f(x) = ${m}x + ${b}$, ${DIFFERENCE_QUOTIENT_ASK}`,
      answer,
      acceptableAnswers: [answer],
      choices: shuffleDraft(rng, [answer, keptH, original, "0"]),
      hint,
      steps: [
        `Expand $f(x+h) = ${m}(x+h) + ${b} = ${m}x + ${m}h + ${b}$.`,
        `Subtract $f(x)$: $(${m}x + ${m}h + ${b}) - (${m}x + ${b}) = ${m}h$.`,
        `Divide by $h$: $\\dfrac{${m}h}{h}$.`,
        `Cancel $h$ for $h \\neq 0$. The simplified quotient is $${m}$.`,
      ],
      mistakePatterns: mistakes,
    };
  }

  const b = roll(0, 5);
  const expr = b === 0 ? "x^2" : `x^2 + ${b}x`;
  const answer = b === 0 ? "2x + h" : `2x + h + ${b}`;
  const dropped = b === 0 ? "2x" : `2x + ${b}`;
  const undivided = b === 0 ? "2xh + h^2" : `2xh + h^2 + ${b}h`;
  const mistakes: MistakePattern[] = [
    PLUGGED_H_ZERO,
    {
      id: "quadratic-dropped-h",
      answer: dropped,
      diagnosis: `Expanding $(x+h)^2$ produces an $h^2$ term in the numerator. Dividing every term by $h$ still leaves one $+h$ term in the simplified quotient.`,
    },
    {
      id: "quadratic-undivided-numerator",
      answer: undivided,
      diagnosis: `The numerator $${undivided}$ was left undivided. Factor $h$ out of that numerator and cancel it with the denominator, since $h \\neq 0$.`,
    },
  ];
  const expanded =
    b === 0
      ? "x^2 + 2xh + h^2"
      : `x^2 + 2xh + h^2 + ${b}x + ${b}h`;
  const subtracted = b === 0 ? "x^2" : `x^2 + ${b}x`;
  const factored = b === 0 ? "h(2x + h)" : `h(2x + h + ${b})`;
  return {
    patternId: "difference-quotient",
    formatConstraint: "canceled-quotient",
    prompt: `If $f(x) = ${expr}$, ${DIFFERENCE_QUOTIENT_ASK}`,
    answer,
    acceptableAnswers: [answer],
    choices: shuffleDraft(rng, [answer, dropped, undivided, "0"]),
    hint,
    steps: [
      `Expand $f(x+h) = ${b === 0 ? "(x+h)^2" : `(x+h)^2 + ${b}(x+h)`} = ${expanded}$.`,
      `Subtract $f(x)$: $(${expanded}) - (${subtracted}) = ${undivided}$.`,
      `Factor $h$ from the numerator: $${undivided} = ${factored}$.`,
      `Divide by $h$ and cancel $h$ for $h \\neq 0$. The simplified quotient is $${answer}$.`,
    ],
    mistakePatterns: mistakes,
  };
}

/**
 * Forced family for limits: cancel the removable factor, then substitute.
 * The first `rng()` call picks `a` in [3, 8] so a fresh twin changes the numbers.
 * `2` is excluded so `a^2` is never the same integer as `2a`.
 */
export function buildCanceledLimit(rng: Rng): ProblemDraft {
  const a = Math.floor(rng() * (8 - 3 + 1)) + 3;
  const answer = String(2 * a);
  const stopped = `x + ${a}`;
  const reported = String(a);
  const mistakes: MistakePattern[] = [
    {
      id: "limit-plugged-hole",
      answer: "0",
      diagnosis:
        "Plugging $x = a$ directly makes the denominator zero. Factor and cancel $(x - a)$ first, then substitute $x = a$.",
    },
    {
      id: "limit-stopped-at-factor",
      answer: stopped,
      diagnosis:
        "That is the simplified expression after canceling $(x - a)$, before taking the limit. Substitute $x = a$ to finish.",
    },
    {
      id: "limit-reported-the-input",
      answer: reported,
      diagnosis:
        "That is the approach value $a$, not the limit $2a$ after substituting $x = a$ into $x + a$.",
    },
  ];
  return {
    patternId: "canceled-limit",
    formatConstraint: "canceled-quotient",
    prompt: `Evaluate $\\lim_{x \\to ${a}} \\dfrac{x^2 - ${a * a}}{x - ${a}}$ as an integer, with no fraction remaining.`,
    answer,
    acceptableAnswers: [answer],
    choices: shuffleDraft(rng, [answer, "0", stopped, reported]),
    hint: `Factor $x^2 - ${a * a}$ as $(x - ${a})(x + ${a})$, cancel $(x - ${a})$ for $x \\neq ${a}$, then substitute $x = ${a}$.`,
    steps: [
      `$x^2 - ${a * a} = (x - ${a})(x + ${a})$.`,
      `Cancel $(x - ${a})$ for $x \\neq ${a}$. The quotient equals $x + ${a}$.`,
      `Substitute $x = ${a}$: $${a} + ${a} = ${answer}$.`,
    ],
    mistakePatterns: mistakes,
  };
}

/**
 * Forced family for definite integrals: subtract the antiderivative at both limits.
 * The first three `rng()` calls pick the power, the lower limit, and the gap so a
 * fresh twin changes the numbers. When `n = 2`, `a = 1`, and `gap = 2`, `gap`
 * becomes `3` so `b` is not `n + 1` and `(n + 1) b^n` is not `b^{n+1}`.
 */
export function buildBothBoundsIntegral(rng: Rng): ProblemDraft {
  const n = rng() < 0.5 ? 1 : 2;
  const a = rng() < 0.5 ? 1 : 2;
  let gap = rng() < 0.5 ? 2 : 3;
  if (n === 2 && a === 1 && gap === 2) gap = 3;
  const b = a + gap;
  const coeff = n + 1;
  const upperVal = Math.pow(b, n + 1);
  const lowerVal = Math.pow(a, n + 1);
  const answerNum = upperVal - lowerVal;
  const evalIntegrand = coeff * Math.pow(b, n);
  const answer = String(answerNum);
  const upperStr = String(upperVal);
  const reversedStr = String(lowerVal - upperVal);
  const evalStr = String(evalIntegrand);
  const integrand = n > 1 ? `${coeff}x^${n}` : `${coeff}x`;
  const antiderivative = n === 1 ? "x^2" : "x^3";
  const mistakes: MistakePattern[] = [
    unevaluatedIntegerSlip(`${b}^${n + 1}-${a}^${n + 1}`),
    {
      id: "integral-upper-only",
      answer: upperStr,
      diagnosis:
        "That is the antiderivative at the upper limit only. A definite integral also subtracts $F(a)$, so the upper value alone is not the area.",
    },
    {
      id: "integral-reversed-bounds",
      answer: reversedStr,
      diagnosis:
        "The bounds were subtracted in reverse order, $F(a) - F(b)$. Keep the upper evaluation first and subtract the lower one.",
    },
    {
      id: "integral-evaluated-integrand",
      answer: evalStr,
      diagnosis:
        "That plugs the upper limit into the integrand itself. Evaluate the antiderivative at both limits, then subtract $F(b) - F(a)$.",
    },
  ];
  return {
    patternId: "ftc-both-bounds",
    formatConstraint: "evaluated-integer",
    prompt:
      "Evaluate $\\int_{" +
      a +
      "}^{" +
      b +
      "} " +
      coeff +
      "x" +
      (n > 1 ? "^" + n : "") +
      "\\,dx$ as an integer, with no fraction remaining.",
    answer,
    acceptableAnswers: [answer],
    choices: shuffleDraft(rng, [answer, upperStr, reversedStr, evalStr]),
    hint: `An antiderivative of $${integrand}$ is $${antiderivative}$. Evaluate $F(${b})$ and $F(${a})$, then subtract.`,
    steps: [
      `An antiderivative of $${integrand}$ is $${antiderivative}$.`,
      `$F(${b}) = ${upperVal}$ and $F(${a}) = ${lowerVal}$.`,
      `Subtract $F(${b}) - F(${a}) = ${upperVal} - ${lowerVal} = ${answerNum}$.`,
    ],
    graphPreset: { f: formatPoly([coeff, ...Array(n).fill(0)]) },
    diagram: { kind: "integral-area", from: a, to: b, power: n, coeff },
    mistakePatterns: mistakes,
  };
}

/**
 * Forced family for derivative applications: absolute extrema of an upward
 * parabola on a closed interval. The first `rng()` call picks maximum versus
 * minimum, and the second picks `s`, so a fresh twin changes the numbers.
 * `s/2 < f(s/2) < f(0) < f(s + 1)`, so the four reported values stay distinct.
 */
export function buildIntervalExtremum(rng: Rng): ProblemDraft {
  const askMax = rng() < 0.5;
  const scales = [4, 6, 8, 10] as const;
  const s = scales[Math.floor(rng() * scales.length)]!;
  const right = s + 1;
  const c = (s * s) / 4 + s / 2 + 1;
  const criticalX = s / 2;
  const criticalVal = s / 2 + 1;
  const leftVal = c;
  const rightVal = right * right - s * right + c;
  const answerNum = askMax ? rightVal : criticalVal;
  const answer = String(answerNum);
  const extreme = askMax ? "maximum" : "minimum";
  const otherExtreme = String(askMax ? criticalVal : rightVal);
  const mistakes: MistakePattern[] = [
    unevaluatedIntegerSlip(askMax ? `${right}^2-${s}*${right}+${c}` : `${s}/2+1`),
    {
      id: "reported-critical-x",
      answer: String(criticalX),
      diagnosis: `That is the critical point $x = ${criticalX}$, where the extremum happens, not the extreme value. Evaluate $f$ there and at both endpoints.`,
    },
    {
      id: "reported-the-other-extreme",
      answer: otherExtreme,
      diagnosis: askMax
        ? "An upward parabola's critical point is the low point, so the absolute maximum is the higher endpoint."
        : "That endpoint exceeds the interior critical point, where an upward parabola reaches its minimum.",
    },
    {
      id: "reported-left-endpoint",
      answer: String(leftVal),
      diagnosis:
        "The left endpoint $x = 0$ sits between the critical minimum and the higher right endpoint, so it is neither extreme.",
    },
  ];
  return {
    patternId: "interval-extremum",
    formatConstraint: "evaluated-integer",
    prompt: `Find the absolute $\\text{${extreme}}$ value of $f(x) = x^2 - ${s}x + ${c}$ on the closed interval $[0, ${right}]$ as an integer, with no fraction remaining.`,
    answer,
    acceptableAnswers: [answer],
    choices: shuffleDraft(rng, [answer, String(criticalX), otherExtreme, String(leftVal)]),
    hint: `Solve $f'(x) = 2x - ${s} = 0$, evaluate $f(0)$, $f(${criticalX})$, and $f(${right})$, then select the absolute ${extreme}.`,
    steps: [
      `$f'(x) = 2x - ${s} = 0$ gives $x = ${criticalX}$.`,
      `$f(0) = ${leftVal}$, $f(${criticalX}) = ${criticalVal}$, and $f(${right}) = ${rightVal}$.`,
      `The absolute ${extreme} is $${answerNum}$.`,
    ],
    mistakePatterns: mistakes,
  };
}
