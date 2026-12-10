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
  "product-quotient-rules": 36,
  "implicit-logarithmic-diff": 38,
  "lhopital-indeterminate-limits": 36,
  "u-substitution-integrals": 38,
  "related-rates-optimization": 40,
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

  function productRuleLinearQuad(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 1, 6);
    const x0 = randInt(rng, 1, 3);
    const uVal = x0 + a;
    const vVal = x0 * x0 + b;
    const vPrime = 2 * x0;
    const ans = vVal + uVal * vPrime;
    return attachMentor(
      "product-rule-linear-quad",
      {
        prompt: `If $f(x) = (x + ${a})(x^2 + ${b})$, find $f'(${x0})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [vPrime, vVal, uVal * vVal, ans + x0])),
        hint: "Use the product rule: $(uv)' = u'v + uv'$, then evaluate at the given input.",
        steps: [
          `Let $u(x) = x + ${a}$ and $v(x) = x^2 + ${b}$, so $u'(x) = 1$ and $v'(x) = 2x$.`,
          `The product rule gives $f'(x) = u'(x)v(x) + u(x)v'(x)$.`,
          `$f'(${x0}) = 1 \\cdot ${vVal} + ${uVal} \\cdot ${vPrime} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${vVal}+${uVal}*${vPrime}`),
        {
          id: "product-of-derivatives",
          answer: String(vPrime),
          diagnosis:
            "The derivative of a product is not the product of the derivatives. Apply the product rule by adding $u'v$ and $uv'$.",
        },
        {
          id: "product-dropped-second-term",
          answer: String(vVal),
          diagnosis:
            "That includes only the first half of the product rule. Add the second term where the first factor stays untouched and the second factor is differentiated.",
        },
      ],
    );
  }

  function productRuleTablePoint(rng: Rng): ProblemDraft {
    const at = randInt(rng, 1, 5);
    const u0 = randInt(rng, 2, 6);
    const up = randInt(rng, 2, 5);
    const v0 = randInt(rng, 2, 6);
    let vp = randInt(rng, 1, 5);
    let ans = up * v0 + u0 * vp;
    if (up * vp === ans) {
      vp += 1;
      ans = up * v0 + u0 * vp;
    }
    return attachMentor(
      "product-rule-table-point",
      {
        prompt: `Suppose $u(${at}) = ${u0}$, $u'(${at}) = ${up}$, $v(${at}) = ${v0}$, and $v'(${at}) = ${vp}$. If $h(x) = u(x)v(x)$, find $h'(${at})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [up * vp, up * v0 - u0 * vp, u0 * v0, ans + u0])),
        hint: `Use the product rule at $x = ${at}$: $h'(${at}) = u'(${at})v(${at}) + u(${at})v'(${at})$.`,
        steps: [
          `$h'(${at}) = u'(${at})v(${at}) + u(${at})v'(${at}) = ${up} \\cdot ${v0} + ${u0} \\cdot ${vp}$.`,
          `$${up} \\cdot ${v0} + ${u0} \\cdot ${vp} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${up}*${v0}+${u0}*${vp}`),
        {
          id: "product-of-derivatives",
          answer: String(up * vp),
          diagnosis:
            "Differentiating a product does not multiply $u'$ by $v'$. Use the product rule by adding $u'v$ and $uv'$ at that input.",
        },
        {
          id: "product-subtracted-terms",
          answer: String(up * v0 - u0 * vp),
          diagnosis:
            "The product rule adds its two cross terms instead of subtracting them. Sum $u'v$ and $uv'$ rather than taking their difference.",
        },
      ],
    );
  }

  function quotientRuleTablePoint(rng: Rng): ProblemDraft {
    const at = randInt(rng, 1, 5);
    const v0 = pick(rng, [2, 3, 4]);
    const k = randInt(rng, 1, 3);
    const u0 = v0 * k;
    const vp = randInt(rng, 1, 4);
    const ans = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const up = ans * v0 + k * vp;
    return attachMentor(
      "quotient-rule-table-point",
      {
        prompt: `Suppose $u(${at}) = ${u0}$, $u'(${at}) = ${up}$, $v(${at}) = ${v0}$, and $v'(${at}) = ${vp}$. If $q(x) = \\dfrac{u(x)}{v(x)}$, find $q'(${at})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-ans, ans * v0, up - vp, ans + 1])),
        hint: "Use the quotient rule: $(u/v)' = (vu' - uv') / v^2$.",
        steps: [
          `$q'(${at}) = \\dfrac{${v0} \\cdot (${up}) - ${u0} \\cdot ${vp}}{${v0}^2}$.`,
          `$\\dfrac{${ans * v0 * v0}}{${v0 * v0}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`((${v0})*(${up})-(${u0})*(${vp}))/${v0}^2`),
        {
          id: "quotient-reversed-numerator",
          answer: String(-ans),
          diagnosis:
            "The numerator terms were subtracted in reverse order. In the quotient rule, subtract $uv'$ from $vu'$ so the sign stays right.",
        },
        {
          id: "quotient-forgot-square-denom",
          answer: String(ans * v0),
          diagnosis:
            "The denominator in the quotient rule must be squared. Dividing by $v$ instead of squaring $v$ leaves the result off by a factor of $v$.",
        },
      ],
    );
  }

  function quotientRuleRationalPoint(rng: Rng): ProblemDraft {
    const c = pick(rng, [1, 2]);
    const x0 = pick(rng, [1, 2]);
    const dVal = x0 + c;
    const denom = dVal * dVal;
    const ans = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    let a = randInt(rng, 2, 5);
    let b = a * c - ans * denom;
    if (b === 0) {
      a += 1;
      b = a * c - ans * denom;
    }
    const numTex = b > 0 ? `${a}x + ${b}` : `${a}x - ${-b}`;
    return attachMentor(
      "quotient-rule-rational-point",
      {
        prompt: `If $q(x) = \\dfrac{${numTex}}{x + ${c}}$, find $q'(${x0})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-ans, ans * dVal, a, ans + 1])),
        hint: `Apply the quotient rule $(vu' - uv')/v^2$, simplify the numerator, and evaluate at $x = ${x0}$.`,
        steps: [
          `$q'(x) = \\dfrac{${a}(x + ${c}) - (${numTex})}{(x + ${c})^2}$.`,
          `$q'(x) = \\dfrac{${a * c - b}}{(x + ${c})^2}$.`,
          `At $x = ${x0}$: $\\dfrac{${a * c - b}}{${denom}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${a}*${c}-(${b}))/${dVal}^2`),
        {
          id: "quotient-reversed-numerator",
          answer: String(-ans),
          diagnosis:
            "The numerator terms were subtracted in reverse order. In the quotient rule, subtract $uv'$ from $vu'$ so the sign stays right.",
        },
        {
          id: "quotient-forgot-square-denom",
          answer: String(ans * dVal),
          diagnosis:
            "The denominator in the quotient rule must be squared. Dividing by the linear denominator instead of its square leaves the answer off by a factor.",
        },
      ],
    );
  }

  function implicitCircleSlope(rng: Rng): ProblemDraft {
    const y0 = randInt(rng, 1, 3);
    const k = randInt(rng, 2, 5);
    const signX = rng() < 0.5 ? 1 : -1;
    const x0 = signX * k * y0;
    const radiusSq = x0 * x0 + y0 * y0;
    const ans = -signX * k;
    return attachMentor(
      "implicit-circle-slope",
      {
        prompt: `The circle $x^2 + y^2 = ${radiusSq}$ passes through $(${x0}, ${y0})$. Use implicit differentiation to find $\\dfrac{dy}{dx}$ at $(${x0}, ${y0})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-ans, -2 * x0, x0, ans + 1])),
        hint: "Differentiate both sides with respect to $x$, remembering the chain rule on $y^2$: $2x + 2y\\frac{dy}{dx} = 0$.",
        steps: [
          `$2x + 2y\\dfrac{dy}{dx} = 0$.`,
          `$\\dfrac{dy}{dx} = -\\dfrac{x}{y}$.`,
          `At $(${x0}, ${y0})$: $-\\dfrac{${x0}}{${y0}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`-(${x0})/${y0}`),
        {
          id: "implicit-forgot-negative",
          answer: String(-ans),
          diagnosis:
            "Moving the $x$-derivative term across the equals sign flips its sign. Differentiate both sides with respect to $x$ and reverse the sign before dividing.",
        },
        {
          id: "implicit-dropped-y-factor",
          answer: String(-2 * x0),
          diagnosis:
            "Remember to divide by the coefficient multiplying the derivative of $y$ after applying the chain rule to the squared $y$ term.",
        },
      ],
    );
  }

  function implicitEllipseSlope(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 4);
    const y0 = randInt(rng, 1, 3);
    const m = randInt(rng, 1, 3);
    const signX = rng() < 0.5 ? 1 : -1;
    const x0 = signX * m * y0;
    const total = a * x0 * x0 + y0 * y0;
    const ans = -a * signX * m;
    return attachMentor(
      "implicit-ellipse-slope",
      {
        prompt: `The curve $${a}x^2 + y^2 = ${total}$ passes through $(${x0}, ${y0})$. Find $\\dfrac{dy}{dx}$ at $(${x0}, ${y0})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-ans, -signX * m, -a, ans + 1])),
        hint: `Differentiate both sides with respect to $x$: $${2 * a}x + 2y\\frac{dy}{dx} = 0$, then solve for $\\frac{dy}{dx}$.`,
        steps: [
          `$${2 * a}x + 2y\\dfrac{dy}{dx} = 0$.`,
          `$\\dfrac{dy}{dx} = -\\dfrac{${a}x}{y}$.`,
          `At $(${x0}, ${y0})$: $-\\dfrac{${a}(${x0})}{${y0}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`-${a}*(${x0})/${y0}`),
        {
          id: "implicit-forgot-negative",
          answer: String(-ans),
          diagnosis:
            "Moving the $x$-derivative term across the equals sign flips its sign. Differentiate both sides carefully before dividing to isolate the derivative.",
        },
        {
          id: "implicit-dropped-coeff",
          answer: String(-signX * m),
          diagnosis:
            "The leading coefficient on the squared $x$ term stays in the numerator after differentiating. Keep that coefficient when solving for the derivative.",
        },
      ],
    );
  }

  function implicitProductXy(rng: Rng): ProblemDraft {
    const x0 = randInt(rng, 1, 3);
    const k = randInt(rng, 1, 4);
    const y0 = k * x0;
    const total = x0 * x0 + x0 * y0;
    const ans = -(2 + k);
    return attachMentor(
      "implicit-product-xy",
      {
        prompt: `The curve $x^2 + xy = ${total}$ passes through $(${x0}, ${y0})$. Use implicit differentiation to find $\\dfrac{dy}{dx}$ at $(${x0}, ${y0})$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-2, 2 + k, -k, ans - 1])),
        hint: "Use the product rule on $xy$: $\\frac{d}{dx}(xy) = y + x\\frac{dy}{dx}$.",
        steps: [
          `$2x + y + x\\dfrac{dy}{dx} = 0$.`,
          `$\\dfrac{dy}{dx} = -\\dfrac{2x + y}{x}$.`,
          `At $(${x0}, ${y0})$: $-\\dfrac{${2 * x0 + y0}}{${x0}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`-(2*${x0}+${y0})/${x0}`),
        {
          id: "implicit-forgot-product-rule",
          answer: "-2",
          diagnosis:
            "Differentiating the product $xy$ requires the product rule, which adds a $y$ term alongside $x$ times the derivative of $y$. Include both terms before solving.",
        },
        {
          id: "implicit-forgot-negative",
          answer: String(2 + k),
          diagnosis:
            "Moving the non-derivative terms to the right-hand side reverses their sign. Subtract them across before dividing by $x$.",
        },
      ],
    );
  }

  function logDiffPowerPoint(rng: Rng): ProblemDraft {
    const base = pick(rng, [2, 3]);
    const shift = base - 1;
    const q = base;
    const p = randInt(rng, 2, 5);
    const c = randInt(rng, 1, 4);
    const f1 = c * base ** q;
    const ans = f1 * (p + 1);
    const lead = c === 1 ? "" : String(c);
    return attachMentor(
      "log-diff-power-point",
      {
        prompt: `Use logarithmic differentiation on $f(x) = ${lead}x^{${p}}(x + ${shift})^{${q}}$ to find $f'(1)$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [p + 1, f1 * p, f1, ans + f1])),
        hint: "Take $\\ln f(x)$ to split products into a sum of logs, differentiate to get $f'(x)/f(x)$, then multiply by $f(1)$.",
        steps: [
          `$\\dfrac{f'(x)}{f(x)} = \\dfrac{${p}}{x} + \\dfrac{${q}}{x + ${shift}}$.`,
          `At $x = 1$: $f(1) = ${f1}$ and $\\dfrac{f'(1)}{f(1)} = ${p} + \\dfrac{${q}}{${base}} = ${p + 1}$.`,
          `$f'(1) = ${f1} \\cdot ${p + 1} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${f1}*(${p}+${q}/${base})`),
        {
          id: "log-diff-forgot-multiply-f",
          answer: String(p + 1),
          diagnosis:
            "That is the logarithmic derivative $f'/f$, not $f'$ itself. Multiply by the function value $f(x)$ at the given point to isolate $f'$.",
        },
        {
          id: "log-diff-dropped-second-term",
          answer: String(f1 * p),
          diagnosis:
            "Taking the logarithm turns a product into a sum of logs, so every factor contributes a term. Include both logarithmic derivative terms before multiplying by $f(x)$.",
        },
      ],
    );
  }

  function lhopitalExpZero(rng: Rng): ProblemDraft {
    const b = randInt(rng, 2, 4);
    const k = randInt(rng, 2, 6);
    const a = b * k;
    return attachMentor(
      "lhopital-exp-zero",
      {
        prompt: `Evaluate $\\lim_{x \\to 0} \\dfrac{e^{${a}x} - 1}{${b}x}$ using L'Hôpital's rule.`,
        answer: String(k),
        acceptableAnswers: [String(k)],
        choices: makeChoices(rng, String(k), numericDistractors(k, [0, a, b, k + 1])),
        hint: "Verify the $0/0$ form, then differentiate numerator and denominator separately.",
        steps: [
          `At $x = 0$, the numerator is $e^0 - 1 = 0$ and the denominator is $0$ (indeterminate $0/0$).`,
          `Apply L'Hôpital's rule: $\\lim_{x \\to 0} \\dfrac{${a}e^{${a}x}}{${b}}$.`,
          `Evaluate at $x = 0$: $\\dfrac{${a}}{${b}} = ${k}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}/${b}`),
        {
          id: "lhopital-plugged-zero",
          answer: "0",
          diagnosis:
            "Direct substitution gives zero over zero, which is indeterminate rather than equal to zero. Differentiate numerator and denominator separately before evaluating the limit.",
        },
        {
          id: "lhopital-forgot-denom-deriv",
          answer: String(a),
          diagnosis:
            "Differentiating the numerator gives the exponential coefficient, but L'Hôpital's rule also differentiates the denominator. Divide by the derivative of the denominator.",
        },
      ],
    );
  }

  function lhopitalInfinityQuad(rng: Rng): ProblemDraft {
    const b = randInt(rng, 2, 4);
    const k = randInt(rng, 2, 6);
    const a = b * k;
    let p = randInt(rng, 1, 7);
    while (p === k || p === a) p += 1;
    const q = randInt(rng, 1, 7);
    const r = randInt(rng, 1, 5);
    return attachMentor(
      "lhopital-infinity-quad",
      {
        prompt: `Evaluate $\\lim_{x \\to \\infty} \\dfrac{${a}x^2 + ${p}x + ${r}}{${b}x^2 + ${q}}$.`,
        answer: String(k),
        acceptableAnswers: [String(k)],
        choices: makeChoices(rng, String(k), numericDistractors(k, [a, p, b, k + 1])),
        hint: "This is an $\\infty/\\infty$ form. Apply L'Hôpital's rule twice (or compare the leading $x^2$ terms).",
        steps: [
          `First derivative ratio: $\\lim_{x \\to \\infty} \\dfrac{${2 * a}x + ${p}}{${2 * b}x}$ (still $\\infty/\\infty$).`,
          `Second derivative ratio: $\\dfrac{${2 * a}}{${2 * b}}$.`,
          `Simplify: $\\dfrac{${2 * a}}{${2 * b}} = ${k}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${2 * a}/${2 * b}`),
        {
          id: "lhopital-numerator-lead-only",
          answer: String(a),
          diagnosis:
            "That keeps only the leading numerator coefficient. Applying L'Hôpital's rule twice divides the numerator's leading coefficient by the denominator's leading coefficient.",
        },
        {
          id: "lhopital-used-linear-coeff",
          answer: String(p),
          diagnosis:
            "Lower-degree terms vanish after differentiating twice. Only the leading squared terms determine the limit at infinity.",
        },
      ],
    );
  }

  function lhopitalFalseTrigger(rng: Rng): ProblemDraft {
    const d = randInt(rng, 2, 4);
    const ans = randInt(rng, 2, 5);
    const c = d * ans;
    const b = randInt(rng, 2, 4);
    const falseVal = pick(rng, [1, 2, 3, 4, 5, 6].filter((v) => v !== ans && v !== c));
    const a = b * falseVal;
    return attachMentor(
      "lhopital-false-trigger",
      {
        prompt: `Evaluate $\\lim_{x \\to 0} \\dfrac{${a}x + ${c}}{${b}x + ${d}}$. Check whether the form is indeterminate before using L'Hôpital's rule.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [falseVal, c, d, ans + 1])),
        hint: "Always test direct substitution first! L'Hôpital's rule only works on indeterminate forms like $0/0$ or $\\infty/\\infty$.",
        steps: [
          `Substitute $x = 0$ directly: numerator $= ${c}$ and denominator $= ${d}$.`,
          `Because the denominator is nonzero, the limit is NOT indeterminate — do not apply L'Hôpital's rule.`,
          `$\\dfrac{${c}}{${d}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${c}/${d}`),
        {
          id: "lhopital-applied-non-indeterminate",
          answer: String(falseVal),
          diagnosis:
            "L'Hôpital's rule applies only to indeterminate forms like zero over zero or infinity over infinity. Here direct substitution has a nonzero denominator, so evaluate directly instead of differentiating.",
        },
        {
          id: "lhopital-dropped-denominator",
          answer: String(c),
          diagnosis:
            "Remember to divide the substituted numerator by the substituted denominator. Evaluating only the numerator ignores the constant in the denominator.",
        },
      ],
    );
  }

  function lhopitalTwiceExpQuad(rng: Rng): ProblemDraft {
    const a = pick(rng, [4, 6, 8]);
    const c = randInt(rng, 1, 6);
    const ans = (c * a * a) / 2;
    const numTex = c === 1 ? `e^{${a}x} - 1 - ${a}x` : `${c}(e^{${a}x} - 1 - ${a}x)`;
    return attachMentor(
      "lhopital-twice-exp-quad",
      {
        prompt: `Evaluate $\\lim_{x \\to 0} \\dfrac{${numTex}}{x^2}$ using L'Hôpital's rule.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [c * a * a, c * a, 0, ans + a])),
        hint: "Apply L'Hôpital's rule once and check if the result is still $0/0$. If so, apply it a second time.",
        steps: [
          `First pass ($0/0$): $\\lim_{x \\to 0} \\dfrac{${c * a}(e^{${a}x} - 1)}{2x}$ (still $0/0$).`,
          `Second pass ($0/0$): $\\lim_{x \\to 0} \\dfrac{${c * a * a}e^{${a}x}}{2}$.`,
          `At $x = 0$: $\\dfrac{${c * a * a}}{2} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${c}*${a}^2/2`),
        {
          id: "lhopital-forgot-divide-two",
          answer: String(c * a * a),
          diagnosis:
            "Differentiating the squared denominator twice produces a factor of two in the denominator. Divide by that factor after applying L'Hôpital's rule twice.",
        },
        {
          id: "lhopital-only-differentiated-once",
          answer: String(c * a),
          diagnosis:
            "After one pass of L'Hôpital's rule, the limit is still zero over zero. Differentiate numerator and denominator a second time so the chain-rule factor appears again.",
        },
      ],
    );
  }

  function usubLinearShiftedSquare(rng: Rng): ProblemDraft {
    const c = randInt(rng, 1, 4);
    const b = randInt(rng, 1, 3);
    const k = randInt(rng, 1, 2);
    const coeff = 3 * k;
    const u0 = c;
    const u1 = b + c;
    const ans = k * (u1 ** 3 - u0 ** 3);
    return attachMentor(
      "usub-linear-shifted-square",
      {
        prompt: `Evaluate $\\int_{0}^{${b}} ${coeff}(x + ${c})^2\\,dx$ using $u$-substitution.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [k * u1 ** 3, k * b ** 3, 3 * ans, ans + k])),
        hint: `Let $u = x + ${c}$ so $du = dx$, and convert both bounds $x = 0$ and $x = ${b}$ into $u$-values.`,
        steps: [
          `Let $u = x + ${c}$ so $du = dx$.`,
          `Transform bounds: $x = 0 \\to u = ${u0}$ and $x = ${b} \\to u = ${u1}$.`,
          `$\\int_{${u0}}^{${u1}} ${coeff}u^2\\,du = ${k === 1 ? "" : k}\\left[${u1}^3 - ${u0}^3\\right] = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${k}*(${u1}^3-${u0}^3)`),
        {
          id: "usub-forgot-lower-bound",
          answer: String(k * u1 ** 3),
          diagnosis:
            "When $x$ starts at zero, the substituted variable $u$ does not start at zero. Convert both bounds into $u$-values and subtract the lower evaluation from the upper one.",
        },
        {
          id: "usub-unadjusted-bounds",
          answer: String(k * b ** 3),
          diagnosis:
            "The original $x$-limits were plugged directly into the $u$-antiderivative. Either transform both limits into $u$-values or substitute $x$ back before evaluating.",
        },
      ],
    );
  }

  function usubLinearScaleDu(rng: Rng): ProblemDraft {
    const a = pick(rng, [2, 3, 4]);
    const d = pick(rng, [1, 2]);
    const b = pick(rng, [1, 2]);
    const k = pick(rng, [1, 2]);
    const coeff = 3 * a * k;
    const u0 = d;
    const u1 = a * b + d;
    const ans = k * (u1 ** 3 - u0 ** 3);
    return attachMentor(
      "usub-linear-scale-du",
      {
        prompt: `Evaluate $\\int_{0}^{${b}} ${coeff}(${a}x + ${d})^2\\,dx$ using $u$-substitution.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [a * ans, k * u1 ** 3, k * b ** 3, ans + a])),
        hint: `Let $u = ${a}x + ${d}$ so $du = ${a}\\,dx$, giving $dx = \\frac{du}{${a}}$, and transform both limits.`,
        steps: [
          `Let $u = ${a}x + ${d}$, so $dx = \\dfrac{du}{${a}}$ and bounds become $u = ${u0}$ to $u = ${u1}$.`,
          `Rewrite: $\\int_{${u0}}^{${u1}} ${3 * k}u^2\\,du$.`,
          `Evaluate: $${k === 1 ? "" : k}(${u1}^3 - ${u0}^3) = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${k}*(${u1}^3-${u0}^3)`),
        {
          id: "usub-forgot-du-factor",
          answer: String(a * ans),
          diagnosis:
            "When substituting $u = ax + d$, the differential divides by the inner slope $a$. Forgetting that scaling factor leaves the integral multiplied by $a$.",
        },
        {
          id: "usub-forgot-lower-bound",
          answer: String(k * u1 ** 3),
          diagnosis:
            "Even though the lower $x$-limit is zero, the transformed lower $u$-limit is nonzero. Evaluate the antiderivative at both transformed limits and subtract.",
        },
      ],
    );
  }

  function usubQuadPower(rng: Rng): ProblemDraft {
    const b = randInt(rng, 1, 3);
    const d = randInt(rng, 1, 4);
    const k = randInt(rng, 1, 3);
    const coeff = 4 * k;
    const u0 = d;
    const u1 = b * b + d;
    const ans = k * (u1 * u1 - u0 * u0);
    return attachMentor(
      "usub-quad-power",
      {
        prompt: `Evaluate $\\int_{0}^{${b}} ${coeff}x(x^2 + ${d})\\,dx$ using $u$-substitution.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [2 * ans, k * b * b, k * u1 * u1, ans + k])),
        hint: `Let $u = x^2 + ${d}$, so $du = 2x\\,dx$ and $x\\,dx = \\frac{du}{2}$. Transform the bounds $x = 0$ and $x = ${b}$.`,
        steps: [
          `Let $u = x^2 + ${d}$ so $x\\,dx = \\dfrac{du}{2}$ and bounds become $u = ${u0}$ to $u = ${u1}$.`,
          `Rewrite: $\\int_{${u0}}^{${u1}} ${2 * k}u\\,du$.`,
          `Evaluate: $${k === 1 ? "" : k}(${u1}^2 - ${u0}^2) = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${k}*(${u1}^2-${u0}^2)`),
        {
          id: "usub-forgot-du-factor",
          answer: String(2 * ans),
          diagnosis:
            "Substituting $u$ turns $x\\,dx$ into half of $du$. Forgetting to divide by the coefficient from $du$ doubles the value of the integral.",
        },
        {
          id: "usub-unadjusted-bounds",
          answer: String(k * b * b),
          diagnosis:
            "The original $x$-limits were substituted into the $u$-antiderivative without transforming them. Convert both limits into $u$-values before subtracting.",
        },
      ],
    );
  }

  function usubShiftedBoundsRoot(rng: Rng): ProblemDraft {
    const tuples: readonly [number, number, number][] = [[2, 1, 3], [2, 2, 4], [3, 1, 2], [3, 2, 4], [3, 1, 4], [3, 2, 5]];
    const [k, r0, r1] = pick(rng, tuples);
    const a = randInt(rng, 0, 2);
    const m = randInt(rng, 1, 2);
    const b = a + (r1 * r1 - r0 * r0) / k;
    const d = r0 * r0 - k * a;
    const coeff = 3 * k * m;
    const ans = 2 * m * (r1 ** 3 - r0 ** 3);
    const insideTex = d === 0 ? `${k}x` : d > 0 ? `${k}x + ${d}` : `${k}x - ${-d}`;
    return attachMentor(
      "usub-shifted-bounds-root",
      {
        prompt: `Evaluate $\\int_{${a}}^{${b}} ${coeff}\\sqrt{${insideTex}}\\,dx$ using $u$-substitution.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [k * ans, 2 * m * r1 ** 3, m * (r1 ** 3 - r0 ** 3), ans + m])),
        hint: `Let $u = ${insideTex}$ so $dx = \\frac{du}{${k}}$, convert the bounds to $u = ${r0 * r0}$ and $u = ${r1 * r1}$, and integrate $u^{1/2}$.`,
        steps: [
          `Let $u = ${insideTex}$, so $dx = \\dfrac{du}{${k}}$ and bounds become $u = ${r0 * r0}$ to $u = ${r1 * r1}$.`,
          `Rewrite: $\\int_{${r0 * r0}}^{${r1 * r1}} ${3 * m}u^{1/2}\\,du = \\left[${2 * m}u^{3/2}\\right]_{${r0 * r0}}^{${r1 * r1}}$.`,
          `Evaluate: $${2 * m}(${r1}^3 - ${r0}^3) = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`2*${m}*(${r1}^3-${r0}^3)`),
        {
          id: "usub-forgot-du-factor",
          answer: String(k * ans),
          diagnosis:
            "Substituting the linear expression inside the radical divides $dx$ by the coefficient of $x$. Forgetting that $du$ scaling factor multiplies the integral by that slope.",
        },
        {
          id: "usub-forgot-lower-bound",
          answer: String(2 * m * r1 ** 3),
          diagnosis:
            "Only the upper transformed limit was evaluated. Subtract the antiderivative evaluated at the transformed lower limit as well.",
        },
      ],
    );
  }

  function relatedRatesExpandingCircle(rng: Rng): ProblemDraft {
    const dr = randInt(rng, 2, 5);
    let r = randInt(rng, 3, 8);
    if (r === 2 * dr) r += 1;
    const ans = 2 * r * dr;
    return attachMentor(
      "related-rates-expanding-circle",
      {
        prompt: `A circle's radius increases at $${dr}$ cm/s. When $r = ${r}$ cm, the area grows at $k\\pi\\text{ cm}^2/\\text{s}$. What is $k$?`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [r * dr, r * r, 2 * r, ans + dr])),
        hint: "Differentiate $A = \\pi r^2$ with respect to $t$: $\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$.",
        steps: [
          `Differentiate $A = \\pi r^2$ with respect to time: $\\dfrac{dA}{dt} = 2\\pi r \\dfrac{dr}{dt}$.`,
          `Substitute $r = ${r}$ and $\\dfrac{dr}{dt} = ${dr}$: $k = 2 \\cdot ${r} \\cdot ${dr}$.`,
          `$k = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`2*${r}*${dr}`),
        {
          id: "related-rates-forgot-two",
          answer: String(r * dr),
          diagnosis:
            "Differentiating the squared radius brings down a factor of two alongside the radius and its rate. Multiply by that factor when finding the area rate.",
        },
        {
          id: "related-rates-used-area",
          answer: String(r * r),
          diagnosis:
            "That is the area coefficient at that instant, not the rate at which the area is growing. Differentiate the area formula with respect to time using the chain rule.",
        },
      ],
    );
  }

  function relatedRatesSlidingLadder(rng: Rng): ProblemDraft {
    const ladders: readonly [number, number, number, number, number][] = [
      [3, 4, 5, 4, -3],
      [4, 3, 5, 3, -4],
      [6, 8, 10, 4, -3],
      [8, 6, 10, 3, -4],
      [5, 12, 13, 12, -5],
      [12, 5, 13, 5, -12],
      [8, 15, 17, 15, -8],
      [15, 8, 17, 8, -15],
    ];
    const [x, y, len, baseDx, baseAns] = pick(rng, ladders);
    const m = randInt(rng, 1, 2);
    const dx = baseDx * m;
    const ans = baseAns * m;
    return attachMentor(
      "related-rates-sliding-ladder",
      {
        prompt: `A $${len}$-ft ladder slides down a vertical wall. When the foot is $${x}$ ft from the wall (height $y = ${y}$ ft), the foot moves away at $${dx}$ ft/s. Find $\\dfrac{dy}{dt}$ in ft/s.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [-ans, -dx, dx, ans - 1])),
        hint: "Differentiate $x^2 + y^2 = L^2$ with respect to $t$: $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$, so $\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt}$.",
        steps: [
          `Differentiate $x^2 + y^2 = ${len}^2$: $x\\dfrac{dx}{dt} + y\\dfrac{dy}{dt} = 0$.`,
          `Solve for $\\dfrac{dy}{dt} = -\\dfrac{x}{y}\\dfrac{dx}{dt} = -\\dfrac{${x} \\cdot ${dx}}{${y}}$.`,
          `$\\dfrac{dy}{dt} = ${ans}$ ft/s.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`-(${x}*${dx})/${y}`),
        {
          id: "related-rates-forgot-negative",
          answer: String(-ans),
          diagnosis:
            "As the base slides away from the wall, the top of the ladder moves downward so its height decreases. Keep the negative sign when solving for the vertical rate.",
        },
        {
          id: "related-rates-equal-speed",
          answer: String(-dx),
          diagnosis:
            "The top and bottom of a sliding ladder do not move at equal speeds unless the distances match. Multiply the horizontal speed by the ratio of horizontal distance to height.",
        },
      ],
    );
  }

  function optimizationFencedArea(rng: Rng): ProblemDraft {
    const w = pick(rng, [4, 5, 6, 7, 8, 9, 10, 12]);
    const perimeter = 4 * w;
    const len = 2 * w;
    const ans = w * len;
    return attachMentor(
      "optimization-fenced-area",
      {
        prompt: `A rectangular pen borders a straight river (so only three sides need fencing) with $${perimeter}$ meters of fence. What is the maximum possible area in square meters?`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [w * w, w, len, ans + w])),
        hint: `Write $2w + l = ${perimeter}$, maximize $A(w) = w(${perimeter} - 2w)$ by setting $A'(w) = 0$, then compute the area.`,
        steps: [
          `With $l = ${perimeter} - 2w$, the area is $A(w) = ${perimeter}w - 2w^2$.`,
          `Set $A'(w) = ${perimeter} - 4w = 0$ to get $w = ${w}$ m and $l = ${len}$ m.`,
          `Maximum area $= ${w} \\cdot ${len} = ${ans}$ square meters.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${w}*${len}`),
        {
          id: "optimization-assumed-square",
          answer: String(w * w),
          diagnosis:
            "With only three fenced sides, the optimal pen is not a square. Set the derivative of the area function equal to zero to find both the optimal width and length before multiplying.",
        },
        {
          id: "optimization-reported-width",
          answer: String(w),
          diagnosis:
            "That is the optimal width where the derivative equals zero, not the maximum area. Multiply the optimal width by the corresponding length to compute the area.",
        },
      ],
    );
  }

  function relatedRatesConeVolume(rng: Rng): ProblemDraft {
    const c = pick(rng, [1, 2]);
    const h = pick(rng, [2, 4, 5, 6]);
    const dh = pick(rng, [3, 6, 9]);
    const ans = c * c * h * h * dh;
    const keptThird = ans / 3;
    const droppedHeightPower = c * c * h * dh;
    const ratioTex = c === 1 ? "r = h" : `r = ${c}h`;
    return attachMentor(
      "related-rates-cone-volume",
      {
        prompt: `Water fills a conical tank with volume $V = \\dfrac{1}{3}\\pi r^2 h$ where $${ratioTex}$. When the depth is $h = ${h}$ cm and rising at $\\dfrac{dh}{dt} = ${dh}$ cm/s, the volume rises at $k\\pi\\text{ cm}^3/\\text{s}$. Find $k$.`,
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: makeChoices(rng, String(ans), numericDistractors(ans, [keptThird, droppedHeightPower, c * h * h, ans + dh])),
        hint: `Substitute $${ratioTex}$ into $V = \\frac{1}{3}\\pi r^2 h$ before differentiating with respect to $t$.`,
        steps: [
          `Substitute $${ratioTex}$: $V = \\dfrac{${c * c}}{3}\\pi h^3$.`,
          `Differentiate with respect to time: $\\dfrac{dV}{dt} = ${c * c === 1 ? "" : c * c}\\pi h^2 \\dfrac{dh}{dt}$.`,
          `At $h = ${h}$ and $\\dfrac{dh}{dt} = ${dh}$: $k = ${c * c} \\cdot ${h}^2 \\cdot ${dh} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${c * c}*${h}^2*${dh}`),
        {
          id: "related-rates-kept-one-third",
          answer: String(keptThird),
          diagnosis:
            "Differentiating the cubed height brings down a factor of three that cancels the one-third in the cone volume formula. Drop that fraction after applying the power rule.",
        },
        {
          id: "related-rates-dropped-height-square",
          answer: String(droppedHeightPower),
          diagnosis:
            "Differentiating the cubed height leaves the height squared, not linear. Square the depth before multiplying by the vertical rate.",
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
    "product-quotient-rules": (rng, difficulty) => {
      if (difficulty === 1) return productRuleLinearQuad(rng);
      if (difficulty === 3) return quotientRuleRationalPoint(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return productRuleTablePoint(rng);
      return quotientRuleTablePoint(rng);
    },
    "implicit-logarithmic-diff": (rng, difficulty) => {
      if (difficulty === 1) return implicitCircleSlope(rng);
      if (difficulty === 3) return logDiffPowerPoint(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return implicitEllipseSlope(rng);
      return implicitProductXy(rng);
    },
    "lhopital-indeterminate-limits": (rng, difficulty) => {
      if (difficulty === 1) return lhopitalExpZero(rng);
      if (difficulty === 3) return lhopitalTwiceExpQuad(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return lhopitalInfinityQuad(rng);
      return lhopitalFalseTrigger(rng);
    },
    "u-substitution-integrals": (rng, difficulty) => {
      if (difficulty === 1) return usubLinearShiftedSquare(rng);
      if (difficulty === 3) return usubShiftedBoundsRoot(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return usubLinearScaleDu(rng);
      return usubQuadPower(rng);
    },
    "related-rates-optimization": (rng, difficulty) => {
      if (difficulty === 1) return relatedRatesExpandingCircle(rng);
      if (difficulty === 3) return relatedRatesConeVolume(rng);
      const mode = randInt(rng, 0, 1);
      if (mode === 0) return relatedRatesSlidingLadder(rng);
      return optimizationFencedArea(rng);
    },
  };
}
