import { checkMathAnswer } from "./answerCheck";
import {
  coordinateFigure,
  createDepthGenerators,
  DEPTH_TARGET_SECONDS,
} from "./depthGenerators";
import { createAlgebraRamps, uncombinedExponentSlip } from "./algebraRamps";
import { createFoundationsRamps } from "./foundationsRamps";
import { createGeometryRamps } from "./geometryRamps";
import {
  CALC_EXPANSION_TARGET_SECONDS,
  createCalcExpansionGenerators,
} from "./calcExpansionGenerators";
import {
  buildBothBoundsIntegral,
  buildCanceledLimit,
  buildDifferenceQuotient,
  buildIntervalExtremum,
  createUpperGenerators,
  UPPER_TARGET_SECONDS,
} from "./upperGenerators";
import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem, MistakePattern } from "./types";

/** Seedable Mulberry32 PRNG for deterministic unit tests + fresh live problems. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}

function shuffle<T>(rng: () => number, items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function formatFrac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = num * den < 0 ? -1 : 1;
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return String(sign * n);
  return `${sign < 0 ? "-" : ""}${n}/${d}`;
}

function linearTerm(coeff: number): string {
  if (coeff === 1) return "x";
  if (coeff === -1) return "-x";
  return `${coeff}x`;
}

function formatLinear(coeff: number, constant: number): string {
  const term = linearTerm(coeff);
  if (constant === 0) return term;
  return `${term} ${constant > 0 ? "+" : "-"} ${Math.abs(constant)}`;
}

/** Integer quotient when it divides evenly, otherwise a simplified fraction. */
function formatQuotient(num: number, den: number): string {
  if (den === 0 || num === 0) return "0";
  if (num % den === 0) return String(num / den);
  return formatFrac(num, den);
}

type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

/** Tag a problem with its pattern and drop slips that are actually correct. */
function attachMentor(
  patternId: string,
  draft: ProblemDraft,
  mistakes: MistakePattern[],
): ProblemDraft {
  const kept: MistakePattern[] = [];
  for (const mistake of mistakes) {
    if (!mistake.answer.trim()) continue;
    if (checkMathAnswer(mistake.answer, draft.answer, draft.acceptableAnswers, draft.formatConstraint)) continue;
    if (kept.some((existing) => checkMathAnswer(mistake.answer, existing.answer))) continue;
    kept.push(mistake);
  }
  return {
    ...draft,
    patternId,
    ...(kept.length > 0 ? { mistakePatterns: kept } : {}),
  };
}

function makeChoices(rng: () => number, answer: string, distractors: string[]): string[] {
  const seen = new Set<string>([answer]);
  const pool: string[] = [answer];
  for (const d of distractors) {
    if (!seen.has(d) && d.trim().length > 0) {
      seen.add(d);
      pool.push(d);
    }
    if (pool.length === 4) break;
  }
  // Type-aware fallback padding if distractors ever collide
  const ineqMatch = answer.match(/^([a-z])\s*(>=|<=|>|<)\s*(-?\d+)$/);
  const fracMatch = answer.match(/^(-?\d+)\/(\d+)$/);
  const linMatch = answer.match(/^(?:(-?\d+)|(-))?x(?:\s*([+-])\s*(\d+))?$/);
  let pad = 1;
  while (pool.length < 4) {
    const num = Number(answer);
    let cand: string;
    if (Number.isFinite(num)) {
      cand = String(num + pad * (pad % 2 === 0 ? 1 : -1));
    } else if (ineqMatch) {
      const bound = Number(ineqMatch[3]);
      const ops = [">=", "<=", ">", "<"];
      const op = ops[pad % ops.length];
      cand = `${ineqMatch[1]} ${op} ${bound + (pad > 2 ? pad : 0)}`;
    } else if (fracMatch) {
      const n = Number(fracMatch[1]);
      const d = Number(fracMatch[2]);
      const alt = formatFrac(n, d + pad);
      cand = alt.includes("/") ? alt : `${n}/${d + pad + 1}`;
    } else if (linMatch) {
      const a = linMatch[1] ? Number(linMatch[1]) : linMatch[2] === "-" ? -1 : 1;
      const b = linMatch[4] ? (linMatch[3] === "-" ? -Number(linMatch[4]) : Number(linMatch[4])) : 0;
      cand = formatLinear(a + (pad % 2 === 0 ? 1 : 0), b + pad);
    } else {
      cand = `${answer} · alt ${pad}`;
    }
    if (!seen.has(cand)) {
      seen.add(cand);
      pool.push(cand);
    }
    pad++;
  }
  return shuffle(rng, pool);
}

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.",
  };
}

function unevaluatedDecimalSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one decimal.",
  };
}

function unreducedFractionSlip(canonical: string): MistakePattern {
  const slash = canonical.indexOf("/");
  const answer =
    slash === -1
      ? `${Number(canonical) * 2}/2`
      : `${Number(canonical.slice(0, slash)) * 2}/${Number(canonical.slice(slash + 1)) * 2}`;
  return {
    id: "fraction-left-unreduced",
    answer,
    diagnosis:
      "That value is right, but the fraction is not in lowest terms. Divide the numerator and the denominator by their greatest common factor.",
  };
}

function orderOfOpsWarmup(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 6);
  const c = randInt(rng, 2, 7);
  const val = a + b * c;
  const wrong = (a + b) * c;
  const ans = String(val);
  return attachMentor(
    "order-ops-add-mul",
    {
      prompt: `Evaluate $${a} + ${b} \\times ${c}$.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [String(wrong), String(a * b + c), String(val + b)]),
      hint: "Multiplication comes before addition (PEMDAS).",
      steps: [
        `Multiply first: $${b} \\times ${c} = ${b * c}$.`,
        `Then add: $${a} + ${b * c} = ${val}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      unevaluatedIntegerSlip(`${a}+${b}*${c}`),
      {
        id: "added-before-multiplying",
        answer: String(wrong),
        diagnosis: `Addition was done first: $(${a} + ${b}) \\times ${c}$. Multiplication comes before addition, so $${b} \\times ${c}$ happens before adding $${a}$.`,
      },
    ],
  );
}

function orderOfOpsMastery(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 1, 4);
  const c = randInt(rng, 1, 6);
  const sum = a + b;
  const val = sum * sum - c;
  const ans = String(val);
  const squaredSeparately = a * a + b - c;
  return attachMentor(
    "order-ops-power-parens",
    {
      prompt: `Evaluate $(${a} + ${b})^2 - ${c}$.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [
        String(squaredSeparately),
        String(a + b * b - c),
        String(val + c),
      ]),
      hint: "Parentheses first, then the exponent, then subtract.",
      steps: [
        `Parentheses first: $${a} + ${b} = ${sum}$.`,
        `Square that sum: $${sum}^2 = ${sum * sum}$.`,
        `Subtract: $${sum * sum} - ${c} = ${val}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      unevaluatedIntegerSlip(`(${a}+${b})^2-${c}`),
      {
        id: "ignored-parentheses",
        answer: String(squaredSeparately),
        diagnosis: `Only $${a}$ was squared, and $${b}$ was added afterward. The parentheses group $${a} + ${b}$ first, and that whole sum of $${sum}$ is what gets squared.`,
      },
    ],
  );
}

function fractionAddSame(rng: () => number): ProblemDraft {
  const d = pick(rng, [2, 3, 4, 5, 6, 8]);
  const n1 = randInt(rng, 1, d - 1);
  const n2 = randInt(rng, 1, d - 1);
  const sum = n1 + n2;
  const ans = formatFrac(sum, d);
  const addedDens = formatFrac(sum, d + d);
  const subtracted = formatFrac(Math.abs(n1 - n2), d);
  return attachMentor(
    "fraction-add-same",
    {
      prompt: `Compute $\\frac{${n1}}{${d}} + \\frac{${n2}}{${d}}$ (give a simplified fraction).`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [addedDens, subtracted === ans ? formatFrac(sum, d + 1) : subtracted, formatFrac(sum + 1, d)]),
      formatConstraint: "simplified-fraction",
      hint: "The denominators already match. Add the numerators and keep the denominator.",
      steps: [
        `The denominator is already $${d}$.`,
        `Add the numerators: $${n1} + ${n2} = ${sum}$.`,
        `Simplified: $${ans}$.`,
      ],
      diagram: {
        kind: "fraction-bar",
        bars: [
          { parts: d, filled: n1, label: `${n1}/${d}` },
          { parts: d, filled: n2, label: `${n2}/${d}` },
        ],
      },
    },
    [
      unreducedFractionSlip(ans),
      {
        id: "added-denominators",
        answer: addedDens,
        diagnosis:
          "The denominators were added too. These fractions already share a denominator, so only the numerators are added and the shared denominator stays the same.",
      },
    ],
  );
}

function fractionSubUnlike(rng: () => number): ProblemDraft {
  const pairs: [number, number][] = [
    [2, 3],
    [3, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [3, 8],
    [5, 6],
    [4, 6],
    [5, 8],
  ];
  let [d1, d2] = pick(rng, pairs);
  let n1 = randInt(rng, 1, d1 - 1);
  let n2 = randInt(rng, 1, d2 - 1);
  if (n1 * d2 < n2 * d1) {
    const swapN = n1;
    const swapD = d1;
    n1 = n2;
    d1 = d2;
    n2 = swapN;
    d2 = swapD;
  } else if (n1 * d2 === n2 * d1) {
    if (n1 + 1 < d1) n1 += 1;
    else if (n2 > 1) n2 -= 1;
    else {
      n1 = 3;
      d1 = 4;
      n2 = 1;
      d2 = 3;
    }
  }
  if (!(n1 * d2 > n2 * d1) || d1 === d2) {
    n1 = 3;
    d1 = 4;
    n2 = 1;
    d2 = 3;
  }
  const common = lcm(d1, d2);
  const left = n1 * (common / d1);
  const right = n2 * (common / d2);
  const num = left - right;
  const ans = formatFrac(num, common);
  const added = formatFrac(left + right, common);
  return attachMentor(
    "fraction-sub-unlike",
    {
      prompt: `Compute $\\frac{${n1}}{${d1}} - \\frac{${n2}}{${d2}}$ (give a simplified fraction).`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [added, formatFrac(num + 1, common), formatFrac(left, common)]),
      formatConstraint: "simplified-fraction",
      hint: `Rewrite both fractions with denominator $${common}$, then subtract the numerators.`,
      steps: [
        `Common denominator: $\\text{LCM}(${d1}, ${d2}) = ${common}$.`,
        `Rewrite: $\\frac{${left}}{${common}} - \\frac{${right}}{${common}} = \\frac{${num}}{${common}}$.`,
        `Simplified: $${ans}$.`,
      ],
      diagram: {
        kind: "fraction-bar",
        bars: [
          { parts: d1, filled: n1, label: `${n1}/${d1}` },
          { parts: d2, filled: n2, label: `${n2}/${d2}` },
        ],
      },
    },
    [
      unreducedFractionSlip(ans),
      {
        id: "added-instead-of-subtracted",
        answer: added,
        diagnosis:
          "The fractions were added. This is a subtraction, so after a common denominator the numerators are subtracted rather than combined.",
      },
      {
        id: "subtracted-denominators",
        answer: formatFrac(n1 - n2, d1 - d2),
        diagnosis:
          "The numerators were subtracted and the denominators were subtracted. Unlike denominators need a common denominator before the numerators can be subtracted.",
      },
    ],
  );
}

function signedWarmup(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 12);
  const b = randInt(rng, 1, 9);
  const val = a - b;
  const ans = String(val);
  return attachMentor(
    "add-a-negative",
    {
      prompt: `Evaluate $${a} + (-${b})$.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [String(a + b), String(-(a + b)), String(val + 2)]),
      hint: "Adding a negative is the same as subtracting that positive.",
      steps: [
        `Rewrite $${a} + (-${b})$ as $${a} - ${b}$.`,
        `$${a} - ${b} = ${val}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      unevaluatedIntegerSlip(`${a}+(-${b})`),
      {
        id: "added-the-absolute-value",
        answer: String(a + b),
        diagnosis: `The negative on $${b}$ was dropped, so the numbers were added. Adding a negative subtracts: $${a} - ${b} = ${val}$.`,
      },
    ],
  );
}

function signedMastery(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 6);
  const c = randInt(rng, 1, 8);
  const product = a * b;
  const val = product + c;
  const ans = String(val);
  const missedNegative = product - c;
  return attachMentor(
    "negative-product-minus-negative",
    {
      prompt: `Evaluate $(-${a}) \\times (-${b}) - (-${c})$.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: makeChoices(rng, ans, [String(missedNegative), String(-product + c), String(val + 2)]),
      hint: "A negative times a negative is positive, and subtracting a negative adds.",
      steps: [
        `Multiply first: $(-${a}) \\times (-${b}) = ${product}$.`,
        `Subtracting a negative adds: $${product} - (-${c}) = ${product} + ${c} = ${val}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      unevaluatedIntegerSlip(`(-${a})*(-${b})-(-${c})`),
      {
        id: "subtracted-instead-of-adding-negative",
        answer: String(missedNegative),
        diagnosis: `$- (-${c})$ was treated as subtracting $${c}$. Subtracting a negative adds that number, so $${product} - (-${c}) = ${val}$.`,
      },
      {
        id: "same-signs-as-negative",
        answer: String(-product + c),
        diagnosis: `A negative times a negative was treated as negative. $(-${a}) \\times (-${b})$ is $${product}$, and then subtracting $(-${c})$ adds $${c}$.`,
      },
    ],
  );
}

function twoStepWarmup(rng: () => number): ProblemDraft {
  const x = randInt(rng, 1, 8);
  const b = randInt(rng, 1, 6);
  const rhs = 2 * x + b;
  const ans = String(x);
  const signFlip = formatQuotient(rhs + b, 2);
  return attachMentor(
    "two-step-add",
    {
      prompt: `Solve for $x$: $2x + ${b} = ${rhs}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x = ${ans}`],
      choices: makeChoices(rng, ans, [signFlip, String(x + 2), String(x + b)]),
      hint: `First subtract $${b}$ on both sides, then divide by $2$.`,
      steps: [
        `Subtract $${b}$: $2x = ${2 * x}$.`,
        `Divide by $2$: $x = ${x}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      {
        id: "expression-left-unevaluated",
        answer: `(${rhs}-${b})/2`,
        diagnosis:
          "That quotient equals the solution, but the arithmetic is not finished yet. Subtract and divide to write a single plain integer.",
      },
      {
        id: "sign-flip-across-equals",
        answer: signFlip,
        diagnosis:
          "The constant term has to flip its sign when it crosses the equals sign. Since the equation adds that constant, undo it by subtracting before dividing by the coefficient.",
      },
    ],
  );
}

function twoStepMastery(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 6);
  const x = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 8);
  const rhs = -a * x + b;
  const ans = String(x);
  return attachMentor(
    "two-step-negative-coeff",
    {
      prompt: `Solve for $x$: $-${a}x + ${b} = ${rhs}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x = ${ans}`],
      choices: makeChoices(rng, ans, [String(-x), String(x + a), String(b - x)]),
      hint: `Subtract $${b}$, then divide by $-${a}$. Dividing by a negative flips the sign of $x$.`,
      steps: [
        `Subtract $${b}$: $-${a}x = ${-a * x}$.`,
        `Divide by $-${a}$: $x = ${x}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      {
        id: "expression-left-unevaluated",
        answer: `(${rhs}-${b})/(-${a})`,
        diagnosis:
          "That quotient equals the solution, but the arithmetic is not finished yet. Simplify the numerator and divide by the negative coefficient to write one plain integer.",
      },
      {
        id: "dropped-negative-coefficient",
        answer: String(-x),
        diagnosis:
          "The coefficient of $x$ is negative, not positive. Dividing both sides by a negative coefficient flips the sign of the quotient instead of leaving the opposite sign.",
      },
    ],
  );
}

function multiStepWarmup(rng: () => number): ProblemDraft {
  const c = randInt(rng, 2, 4);
  const gap = randInt(rng, 2, 4);
  const a = c + gap;
  const k = randInt(rng, 1, 3);
  const b = gap * k;
  const x = randInt(rng, 2, 8);
  const d = gap * x + b;
  const ans = String(x);
  const signFlip = String(x + 2 * k);
  return attachMentor(
    "multi-step-both-sides",
    {
      prompt: `Solve for $x$: $${a}x + ${b} = ${c}x + ${d}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x = ${ans}`],
      choices: makeChoices(rng, ans, [signFlip, String(x + 2), String(x + k)]),
      hint: `Subtract $${c}x$ from both sides, then subtract $${b}$.`,
      steps: [
        `Subtract $${c}x$: $${gap}x + ${b} = ${d}$.`,
        `Subtract $${b}$: $${gap}x = ${gap * x}$.`,
        `Divide by $${gap}$: $x = ${x}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      {
        id: "expression-left-unevaluated",
        answer: `(${d}-${b})/${gap}`,
        diagnosis:
          "That quotient equals the solution, but the arithmetic is not finished yet. Finish subtracting and dividing to write a single plain integer.",
      },
      {
        id: "sign-flip-across-equals",
        answer: signFlip,
        diagnosis:
          "The constant term has to flip its sign when it crosses the equals sign. Subtract it from the right-side constant instead of adding it, or $x$ shifts too high.",
      },
    ],
  );
}

function multiStepMastery(rng: () => number): ProblemDraft {
  const c = randInt(rng, 2, 4);
  const gap = randInt(rng, 2, 3);
  const a = c + gap;
  const bMul = randInt(rng, 1, 3);
  const b = gap * bMul;
  const x = randInt(rng, 2, 7);
  const d = gap * x + a * b;
  const ans = String(x);
  const forgotDistribute = String(x + bMul * (a - 1));
  return attachMentor(
    "multi-step-distribute",
    {
      prompt: `Solve for $x$: $${a}(x + ${b}) = ${c}x + ${d}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x = ${ans}`],
      choices: makeChoices(rng, ans, [forgotDistribute, String(x + a), String(x + b)]),
      hint: `Distribute $${a}$ to both terms in the parentheses, then gather the $x$-terms.`,
      steps: [
        `Distribute: $${a}x + ${a * b} = ${c}x + ${d}$.`,
        `Subtract $${c}x$: $${gap}x + ${a * b} = ${d}$.`,
        `Subtract $${a * b}$: $${gap}x = ${gap * x}$, so $x = ${x}$.`,
      ],
      formatConstraint: "evaluated-integer",
    },
    [
      {
        id: "expression-left-unevaluated",
        answer: `(${d}-${a * b})/${gap}`,
        diagnosis:
          "That quotient equals the solution, but the arithmetic is not finished yet. Simplify the numerator and divide to write a single plain integer.",
      },
      {
        id: "forgot-distribute-second-term",
        answer: forgotDistribute,
        diagnosis:
          "The outer factor was multiplied only by $x$. Distribution has to reach every term inside the parentheses, including the constant term, before gathering like terms.",
      },
    ],
  );
}

function inequalityWarmup(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 8);
  const bound = randInt(rng, 0, 9);
  const rhs = a * bound;
  const ans = `x < ${bound}`;
  const flipped = `x > ${bound}`;
  return attachMentor(
    "inequality-positive",
    {
      prompt: `Solve the inequality: $${a}x < ${rhs}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x<${bound}`],
      choices: makeChoices(rng, ans, [flipped, `x <= ${bound}`, `x < ${bound + 1}`]),
      hint: "Divide by the positive coefficient. The $<$ sign stays pointing the same way.",
      steps: [
        `Divide both sides by $+${a}$.`,
        `$x < ${rhs} \\div ${a}$, so $x < ${bound}$.`,
      ],
    },
    [
      {
        id: "flipped-a-positive-division",
        answer: flipped,
        diagnosis: `The inequality was flipped while dividing by $${a}$. A positive divisor keeps the inequality pointing the same way rather than reversing the sign.`,
      },
    ],
  );
}

function inequalityMastery(rng: () => number): ProblemDraft {
  const a = randInt(rng, 2, 6);
  const bound = randInt(rng, -4, 8);
  const c = randInt(rng, 1, 6);
  const rhs = -a * bound + c;
  const ans = `x >= ${bound}`;
  const forgotFlip = `x <= ${bound}`;
  return attachMentor(
    "inequality-negative",
    {
      prompt: `Solve the inequality: $-${a}x + ${c} \\le ${rhs}$.`,
      answer: ans,
      acceptableAnswers: [ans, `x>=${bound}`, `x ≥ ${bound}`],
      choices: makeChoices(rng, ans, [forgotFlip, `x > ${bound}`, `x >= ${bound + 1}`, `x < ${bound}`]),
      hint: `Subtract $${c}$, then divide by $-${a}$. Dividing by a negative number flips $\\le$ to $\\ge$.`,
      steps: [
        `Subtract $${c}$: $-${a}x \\le ${-a * bound}$.`,
        `Divide by $-${a}$ and flip $\\le$ to $\\ge$: $x \\ge ${bound}$.`,
      ],
    },
    [
      {
        id: "forgot-inequality-flip",
        answer: forgotFlip,
        diagnosis: `Dividing by $-${a}$ divides by a negative number, which flips the inequality. $\\le$ should become $\\ge$. The sign was left unchanged, so the solution points the wrong way.`,
      },
    ],
  );
}

const TARGET_SECONDS_BY_NODE: Record<string, number> = {
  "place-value": 18,
  "multi-digit-ops": 25,
  "order-of-ops": 22,
  "factors-multiples": 25,
  "integers-negatives": 18,
  "fraction-meaning": 20,
  "fraction-add-sub": 28,
  "fraction-mul-div": 26,
  "decimal-place-ops": 24,
  "fractions-decimals-conv": 22,
  "signed-arithmetic": 22,
  "ratios-rates": 24,
  "proportions": 26,
  "percent-basics": 22,
  "percent-change": 28,
  "word-problem-modeling": 32,
  "exponents-roots": 20,
  "scientific-notation": 24,
  "algebra-expressions": 22,
  "like-terms-distributive": 26,
  "integer-exponents": 25,
  "one-step-equations": 20,
  "two-step-equations": 25,
  "multi-step-equations": 32,
  "linear-inequalities": 28,
  "slope-intercept": 28,
  "linear-systems": 36,
  "perimeter-area": 24,
  "circles": 26,
  "angles-triangles": 24,
  "pythagorean-theorem": 28,
  "stats-probability": 26,
  ...DEPTH_TARGET_SECONDS,
  ...UPPER_TARGET_SECONDS,
  ...CALC_EXPANSION_TARGET_SECONDS,
};

const { ramps: foundationsRamps, forced: forcedFoundationDrafts } = createFoundationsRamps({
  gcd,
  lcm,
  randInt,
  pick,
  makeChoices,
  attachMentor,
  formatFrac,
  formatLinear,
});

const algebraRamps = createAlgebraRamps({
  randInt,
  pick,
  makeChoices,
  attachMentor,
  formatFrac,
  formatLinear,
});

const geometryRamps = createGeometryRamps({
  randInt,
  pick,
  makeChoices,
  attachMentor,
  formatFrac,
  formatLinear,
});

const calcExpansionGenerators = createCalcExpansionGenerators({
  randInt,
  pick,
  makeChoices,
  attachMentor,
  formatFrac,
  formatLinear,
});

const GENERATORS: Record<string, (rng: () => number, difficulty?: DifficultyLevel) => ProblemDraft> = {
  // TIER 1
  "place-value": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["place-value"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["place-value"].mastery(rng);
    const digits = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const th = digits[0]!;
    const hu = digits[1]!;
    const te = digits[2]!;
    const on = digits[3]!;
    const num = th * 1000 + hu * 100 + te * 10 + on;
    const askHundreds = rng() < 0.5;
    if (askHundreds) {
      const ans = String(hu * 100);
      return attachMentor(
        "place-value-hundreds",
        {
          prompt: `What is the value of the digit $${hu}$ in $${num.toLocaleString("en-US")}$?`,
          answer: ans,
          acceptableAnswers: [ans, (hu * 100).toLocaleString("en-US")],
          choices: makeChoices(rng, ans, [String(hu), String(hu * 10), String(hu * 1000)]),
          hint: "Count columns from the right: ones, tens, hundreds, thousands.",
          steps: [
            `In $${num.toLocaleString("en-US")}$, $${on}$ is ones, $${te}$ is tens, $${hu}$ is hundreds.`,
            `Multiply digit by place: $${hu} \\times 100 = ${hu * 100}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${hu}*100`),
          {
            id: "read-face-value",
            answer: String(hu),
            diagnosis:
              "That digit was read as its face value instead of its place value. Because it sits in the hundreds place, multiply the digit by the value of that column.",
          },
          {
            id: "hundreds-as-tens",
            answer: String(hu * 10),
            diagnosis:
              "That digit was placed in the tens column instead of the hundreds column. Count from the ones place to reach the hundreds column and multiply the digit by that place value.",
          },
        ],
      );
    }
    const ans = String(th * 1000);
    return attachMentor(
      "place-value-thousands",
      {
        prompt: `What is the value of the digit $${th}$ in $${num.toLocaleString("en-US")}$?`,
        answer: ans,
        acceptableAnswers: [ans, (th * 1000).toLocaleString("en-US")],
        choices: makeChoices(rng, ans, [String(th * 100), String(th * 10), String(th)]),
        hint: "The leftmost digit in a 4-digit number is in the thousands place.",
        steps: [
          `The digit $${th}$ sits in the thousands column.`,
          `$${th} \\times 1,000 = ${th * 1000}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${th}*1000`),
        {
          id: "thousands-as-hundreds",
          answer: String(th * 100),
          diagnosis:
            "That digit was placed in the hundreds column instead of the thousands column. Count from the ones place to reach the thousands column and multiply the digit by that place value.",
        },
        {
          id: "read-face-value",
          answer: String(th),
          diagnosis:
            "That digit was read as its face value instead of its place value. Because it sits in the thousands place, multiply the digit by the value of that column.",
        },
      ],
    );
  },

  "multi-digit-ops": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["multi-digit-ops"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["multi-digit-ops"].mastery(rng);
    if (rng() < 0.5) {
      const a = randInt(rng, 14, 38);
      const b = pick(rng, [12, 14, 15, 16, 18, 25]);
      const prod = a * b;
      const ans = String(prod);
      return attachMentor(
        "multi-digit-multiply",
        {
          prompt: `Compute $${a} \\times ${b}$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(prod + b), String(prod - a), String(a * (b - 10))]),
          hint: `Split $${b}$ into $10 + ${b - 10}$, multiply each part by $${a}$, and add.`,
          steps: [
            `$${a} \\times 10 = ${a * 10}$.`,
            `$${a} \\times ${b - 10} = ${a * (b - 10)}$.`,
            `Add: $${a * 10} + ${a * (b - 10)} = ${prod}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}*${b}`),
          {
            id: "dropped-ones-partial",
            answer: String(a * (b - 10)),
            diagnosis: `Only the tens part of $${b}$ was multiplied. $${b - 10}$ is still left, and $${a} \\times ${b - 10}$ has to be added to $${a * 10}$.`,
          },
        ],
      );
    }
    const total = randInt(rng, 400, 950);
    const sub = randInt(rng, 125, total - 80);
    const diff = total - sub;
    const ans = String(diff);
    return attachMentor(
      "multi-digit-subtract",
      {
        prompt: `Compute $${total} - ${sub}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(diff + 10), String(diff - 10), String(diff + 100)]),
        hint: `Count up from $${sub}$ to the next hundred, then up to $${total}$.`,
        steps: [
          `Line up hundreds, tens, and ones carefully.`,
          `$${total} - ${sub} = ${diff}$ (check: $${diff} + ${sub} = ${total}$).`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${total}-${sub}`),
        {
          id: "regroup-off-by-ten",
          answer: String(diff + 10),
          diagnosis: `A ten was dropped while regrouping. $${total} - ${sub}$ is $${diff}$, which is $10$ less than this result.`,
        },
      ],
    );
  },

  "order-of-ops": (rng, difficulty) => {
    if (difficulty === 1) return orderOfOpsWarmup(rng);
    if (difficulty === 3) return orderOfOpsMastery(rng);
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 6);
    const c = randInt(rng, 2, 7);
    if (rng() < 0.5) {
      const val = a + b * c;
      const wrong = (a + b) * c;
      const ans = String(val);
      return attachMentor(
        "order-ops-add-mul",
        {
          prompt: `Evaluate $${a} + ${b} \\times ${c}$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(wrong), String(a * b + c), String(val + b)]),
          hint: "Multiplication comes before addition (PEMDAS).",
          steps: [
            `Multiply first: $${b} \\times ${c} = ${b * c}$.`,
            `Then add: $${a} + ${b * c} = ${val}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}+${b}*${c}`),
          {
            id: "added-before-multiplying",
            answer: String(wrong),
            diagnosis: `Addition was done first: $(${a} + ${b}) \\times ${c}$. Multiplication comes before addition, so $${b} \\times ${c}$ happens before adding $${a}$.`,
          },
        ],
      );
    }
    const d = randInt(rng, 2, 5);
    const sum = a + b;
    const val = sum * d - c;
    const ans = String(val);
    const ignoredParens = a + b * d - c;
    return attachMentor(
      "order-ops-parens",
      {
        prompt: `Evaluate $(${a} + ${b}) \\times ${d} - ${c}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(ignoredParens), String(sum * (d - c)), String(val + c)]),
        hint: "Parentheses first, then multiply, then subtract.",
        steps: [
          `Parentheses first: $${a} + ${b} = ${sum}$.`,
          `Multiply next: $${sum} \\times ${d} = ${sum * d}$.`,
          `Subtract: $${sum * d} - ${c} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${a}+${b})*${d}-${c}`),
        {
          id: "ignored-parentheses",
          answer: String(ignoredParens),
          diagnosis: `The parentheses were skipped, so $${b} \\times ${d}$ ran before $${a} + ${b}$. Parentheses come first, and that sum is $${sum}$.`,
        },
      ],
    );
  },

  "factors-multiples": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["factors-multiples"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["factors-multiples"].mastery(rng);
    if (rng() < 0.5) {
      const g = pick(rng, [4, 6, 8, 9, 12]);
      const p1 = pick(rng, [2, 3, 5]);
      let p2 = pick(rng, [2, 3, 5, 7]);
      while (gcd(p1, p2) !== 1) p2 = pick(rng, [2, 3, 5, 7]);
      const a = g * p1;
      const b = g * p2;
      const ans = String(g);
      return attachMentor(
        "factors-gcf",
        {
          prompt: `Find the Greatest Common Factor: $\\text{GCF}(${a}, ${b})$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(Math.max(2, Math.floor(g / 2))), String(lcm(a, b)), String(Math.min(a, b))]),
          hint: "Find the largest whole number that divides both numbers with no remainder.",
          steps: [
            `List shared divisors of $${a}$ and $${b}$.`,
            `$${a} = ${g} \\times ${p1}$ and $${b} = ${g} \\times ${p2}$ (no shared factor left between $${p1}$ and $${p2}$).`,
            `So $\\text{GCF}(${a}, ${b}) = ${g}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}/${p1}`),
          {
            id: "lcm-instead-of-gcf",
            answer: String(lcm(a, b)),
            diagnosis:
              "That is the least common multiple, not the greatest common factor. $\\text{GCF}$ is the largest whole number that divides both numbers.",
          },
        ],
      );
    }
    const pairs: [number, number][] = [[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15], [12, 15]];
    const [a, b] = pick(rng, pairs);
    const ansNum = lcm(a, b);
    const ans = String(ansNum);
    const shared = gcd(a, b);
    return attachMentor(
      "factors-lcm",
      {
        prompt: `Find the Least Common Multiple: $\\text{LCM}(${a}, ${b})$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(a * b), String(shared), String(ansNum * 2)]),
        hint: `Count multiples of $${b}$ ($${b}, ${b * 2}, ${b * 3}\\dots$) until $${a}$ divides evenly.`,
        steps: [
          `Multiples of $${b}$: $${b}, ${b * 2}, ${b * 3}\\dots$`,
          `The smallest multiple divisible by $${a}$ is $${ansNum}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*${b}/${shared}`),
        {
          id: "product-instead-of-lcm",
          answer: String(a * b),
          diagnosis:
            "The numbers were multiplied. Their product is a common multiple, and it is the least common multiple only when the numbers share no factor other than one.",
        },
        {
          id: "gcf-instead-of-lcm",
          answer: String(shared),
          diagnosis:
            "That is the greatest common factor, the largest shared divisor. $\\text{LCM}$ is the smallest positive integer that is a multiple of both numbers.",
        },
      ],
    );
  },

  "integers-negatives": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["integers-negatives"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["integers-negatives"].mastery(rng);
    const start = -randInt(rng, 2, 9);
    const move = randInt(rng, 4, 12);
    const end = start + move;
    const ans = String(end);
    return attachMentor(
      "number-line-move-right",
      {
        prompt: `Start at $${start}$ on a number line and move $${move}$ units to the right. Where do you land?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(start - move), String(-end), String(end + 1)]),
        hint: "Moving right adds; count how many steps it takes to reach 0 first.",
        steps: [
          `From $${start}$ to $0$ takes $${Math.abs(start)}$ units right.`,
          `Remaining move: $${move} - ${Math.abs(start)} = ${end}$ (so you land at $${end}$).`,
        ],
        diagram: {
          kind: "number-line",
          min: Math.min(start, end, 0) - 1,
          max: Math.max(start, end, 0) + 1,
          zero: true,
          points: [{ at: start, label: String(start) }],
          hop: { from: start, to: end, label: `+${move}` },
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${start}+${move}`),
        {
          id: "moved-left",
          answer: String(start - move),
          diagnosis:
            "The move went left, which subtracts. Moving right means adding the given number of units to the starting point on the number line.",
        },
      ],
    );
  },

  // TIER 2
  "fraction-meaning": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["fraction-meaning"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["fraction-meaning"].mastery(rng);
    const k = pick(rng, [2, 3, 4, 5, 6]);
    const bases: [number, number][] = [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]];
    const [n, d] = pick(rng, bases);
    const bigN = n * k;
    const bigD = d * k;
    const ans = `${n}/${d}`;
    const fracDistractors = [
      formatFrac(n, d + 1),
      formatFrac(n, d + 2),
      formatFrac(n + 1, d + 2),
      formatFrac(Math.max(1, d - n), d),
      formatFrac(1, d + 1),
    ].filter((c) => c.includes("/") && c !== ans);
    return attachMentor(
      "simplify-fraction",
      {
        prompt: `Simplify $\\frac{${bigN}}{${bigD}}$ to lowest terms.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, fracDistractors),
        formatConstraint: "simplified-fraction",
        hint: `Find the GCF of $${bigN}$ and $${bigD}$ and divide both top and bottom by it.`,
        steps: [
          `$\\text{GCF}(${bigN}, ${bigD}) = ${k}$.`,
          `$\\frac{${bigN} \\div ${k}}{${bigD} \\div ${k}} = \\frac{${n}}{${d}}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [{ parts: bigD, filled: bigN }],
        },
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "divided-numerator-only",
          answer: formatFrac(n, bigD),
          diagnosis:
            "Only the numerator was divided by the common factor. The denominator has to be divided by that same factor before the fraction is in lowest terms.",
        },
      ],
    );
  },

  "fraction-add-sub": (rng, difficulty) => {
    if (difficulty === 1) return fractionAddSame(rng);
    if (difficulty === 3) return fractionSubUnlike(rng);
    const dens: [number, number][] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [3, 8]];
    const [d1, d2] = pick(rng, dens);
    const n1 = randInt(rng, 1, d1 - 1);
    const n2 = randInt(rng, 1, d2 - 1);
    const common = lcm(d1, d2);
    const num = n1 * (common / d1) + n2 * (common / d2);
    const ans = formatFrac(num, common);
    const wrong = `${n1 + n2}/${d1 + d2}`;
    const subtracted = formatFrac(n1 * (common / d1) - n2 * (common / d2), common);
    return attachMentor(
      "fraction-add-unlike",
      {
        prompt: `Compute $\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}}$ (give a simplified fraction).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [wrong, formatFrac(num + 1, common), formatFrac(Math.abs(n1 * (common / d1) - n2 * (common / d2)) || 1, common)]),
        formatConstraint: "simplified-fraction",
        hint: `Convert both fractions to denominator $${common}$ first, then add numerators.`,
        steps: [
          `Common denominator: $\\text{LCM}(${d1}, ${d2}) = ${common}$.`,
          `Rewrite: $\\frac{${n1 * (common / d1)}}{${common}} + \\frac{${n2 * (common / d2)}}{${common}} = \\frac{${num}}{${common}}$.`,
          `Simplified: $${ans}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [
            { parts: d1, filled: n1, label: `${n1}/${d1}` },
            { parts: d2, filled: n2, label: `${n2}/${d2}` },
          ],
        },
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "added-denominators",
          answer: wrong,
          diagnosis:
            "The numerators were added and the denominators were added. Unlike denominators need a common denominator before the numerators can be added.",
        },
        {
          id: "subtracted-fractions",
          answer: subtracted,
          diagnosis:
            "The fractions were subtracted. The operation is addition, so the numerators are added once both fractions share a common denominator.",
        },
      ],
    );
  },

  "fraction-mul-div": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["fraction-mul-div"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["fraction-mul-div"].mastery(rng);
    const isDiv = rng() < 0.45;
    const d1 = pick(rng, [2, 3, 4, 5, 6]);
    const n1 = randInt(rng, 1, d1 - 1);
    const d2 = pick(rng, [3, 4, 5, 6, 8]);
    const n2 = randInt(rng, 1, d2 - 1);
    if (!isDiv) {
      const num = n1 * n2;
      const den = d1 * d2;
      const ans = formatFrac(num, den);
      const added = formatFrac(n1 + n2, d1 + d2);
      return attachMentor(
        "fraction-multiply",
        {
          prompt: `Multiply: $\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}$ (simplified).`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [added, formatFrac(n1 * d2, d1 * n2), formatFrac(num + 1, den)]),
          formatConstraint: "simplified-fraction",
          hint: "Multiply top times top and bottom times bottom, then simplify.",
          steps: [
            `Multiply across: $\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}} = \\frac{${num}}{${den}}$.`,
            `In lowest terms: $${ans}$.`,
          ],
        },
        [
          unreducedFractionSlip(ans),
          {
            id: "added-numerators-and-denominators",
            answer: added,
            diagnosis:
              "The numerators were added and the denominators were added. Multiplication does not combine fractions that way. Multiply the tops together and the bottoms together, then simplify.",
          },
        ],
      );
    }
    const num = n1 * d2;
    const den = d1 * n2;
    const ans = formatFrac(num, den);
    const forgotFlip = formatFrac(n1 * n2, d1 * d2);
    const inverted = formatFrac(den, num);
    return attachMentor(
      "fraction-divide",
      {
        prompt: `Divide: $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$ (simplified).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [inverted, forgotFlip, formatFrac(num + 1, den)]),
        formatConstraint: "simplified-fraction",
        hint: "Keep the first fraction, flip the second fraction, and multiply.",
        steps: [
          `Multiply by the reciprocal: $\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}} = \\frac{${num}}{${den}}$.`,
          `Simplified: $${ans}$.`,
        ],
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "inverted-fraction-division",
          answer: inverted,
          diagnosis:
            "The first fraction was flipped instead of the second. Dividing by a fraction keeps the first fraction and multiplies by the reciprocal of the divisor. Flipping the dividend turns the quotient upside down.",
        },
        {
          id: "forgot-reciprocal",
          answer: forgotFlip,
          diagnosis:
            "The fractions were multiplied straight across. Division needs the reciprocal first: flip the second fraction, then multiply.",
        },
      ],
    );
  },

  "decimal-place-ops": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["decimal-place-ops"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["decimal-place-ops"].mastery(rng);
    if (rng() < 0.5) {
      const a = randInt(rng, 12, 65) / 10;
      const b = randInt(rng, 15, 89) / 100;
      const sum = Number((a + b).toFixed(2));
      const ans = String(sum);
      const misaligned = String(Number((a + b * 10).toFixed(2)));
      return attachMentor(
        "decimal-align-add",
        {
          prompt: `Compute $${a.toFixed(1)} + ${b.toFixed(2)}$.`,
          answer: ans,
          acceptableAnswers: [ans, sum.toFixed(2)],
          choices: makeChoices(rng, ans, [misaligned, String(Number((a + b + 0.1).toFixed(2))), String(Number((a - b).toFixed(2)))]),
          hint: "Line up the decimal points by writing a trailing 0 on the tenths number.",
          steps: [
            `Write $${a.toFixed(1)}$ as $${a.toFixed(2)}$.`,
            `Add: $${a.toFixed(2)} + ${b.toFixed(2)} = ${sum.toFixed(2)}$.`,
          ],
          formatConstraint: "evaluated-decimal",
        },
        [
          unevaluatedDecimalSlip(`${a.toFixed(1)}+${b.toFixed(2)}`),
          {
            id: "misaligned-decimal",
            answer: misaligned,
            diagnosis: `The decimal points were not lined up, so $${b.toFixed(2)}$ was treated like tenths. Write $${a.toFixed(1)}$ as $${a.toFixed(2)}$ and add in the hundredths column.`,
          },
        ],
      );
    }
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 9);
    const prod = Number(((a * b) / 100).toFixed(2));
    const ans = String(prod);
    const onePlace = String(Number(((a * b) / 10).toFixed(2)));
    return attachMentor(
      "decimal-place-multiply",
      {
        prompt: `Compute $0.${a} \\times 0.${b}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [onePlace, String(Number(((a * b) / 1000).toFixed(3))), String(Number(((a + b) / 10).toFixed(2)))]),
        hint: "Multiply the digits normally, then count 2 decimal places from the right.",
        steps: [
          `Multiply whole digits: $${a} \\times ${b} = ${a * b}$.`,
          `Both factors have $1$ decimal place ($1 + 1 = 2$ total): $${prod}$.`,
        ],
        formatConstraint: "evaluated-decimal",
      },
      [
        unevaluatedDecimalSlip(`0.${a}*0.${b}`),
        {
          id: "counted-one-decimal-place",
          answer: onePlace,
          diagnosis: `Only one decimal place was counted. Each factor has one decimal place, so the product needs $1 + 1 = 2$ places: $${prod}$.`,
        },
      ],
    );
  },

  "fractions-decimals-conv": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["fractions-decimals-conv"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["fractions-decimals-conv"].mastery(rng);
    const bank: Array<[number, number, string]> = [
      [1, 4, "0.25"],
      [3, 4, "0.75"],
      [1, 5, "0.2"],
      [2, 5, "0.4"],
      [3, 5, "0.6"],
      [4, 5, "0.8"],
      [1, 8, "0.125"],
      [3, 8, "0.375"],
      [5, 8, "0.625"],
      [7, 8, "0.875"],
      [3, 10, "0.3"],
      [7, 20, "0.35"],
    ];
    const [n, d, dec] = pick(rng, bank);
    if (rng() < 0.5) {
      return attachMentor(
        "fraction-to-decimal",
        {
          prompt: `Convert $\\frac{${n}}{${d}}$ to a decimal.`,
          answer: dec,
          acceptableAnswers: [dec],
          choices: makeChoices(rng, dec, [
            String(Number((Number(dec) + 0.1).toFixed(3))),
            String(Number((n / (d + 1)).toFixed(2))),
            String(Number((Number(dec) + 0.05).toFixed(3))),
          ]),
          formatConstraint: "decimal",
          hint: `Divide numerator $${n}$ by denominator $${d}$.`,
          steps: [
            `$\\frac{${n}}{${d}} = ${n} \\div ${d}$.`,
            `$${n} \\div ${d} = ${dec}$.`,
          ],
        },
        [
          {
            id: "inverted-fraction",
            answer: formatFrac(d, n),
            diagnosis:
              "The fraction was flipped before dividing. Divide the numerator by the denominator. Dividing the denominator by the numerator runs the conversion upside down.",
          },
        ],
      );
    }
    const ans = `${n}/${d}`;
    const fracDistractors = [
      formatFrac(n, d + 1),
      formatFrac(n, d + 2),
      formatFrac(n + 1, d + 2),
      formatFrac(Math.max(1, d - n), d),
      formatFrac(1, d + 3),
    ].filter((c) => c.includes("/") && c !== ans);
    return attachMentor(
      "decimal-to-fraction",
      {
        prompt: `Write $${dec}$ as a simplified fraction.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, fracDistractors),
        formatConstraint: "simplified-fraction",
        hint: "Write the decimal over 10, 100, or 1000, then simplify by the GCF.",
        steps: [
          `Convert $${dec}$ into a fraction over a power of $10$, then divide top and bottom by their GCF.`,
          `Simplified form: $\\frac{${n}}{${d}}$.`,
        ],
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "reciprocal-of-decimal",
          answer: formatFrac(d, n),
          diagnosis:
            "The fraction was turned upside down. The decimal names how many parts sit in the whole, and the reciprocal swaps those two counts.",
        },
      ],
    );
  },

  "signed-arithmetic": (rng, difficulty) => {
    if (difficulty === 1) return signedWarmup(rng);
    if (difficulty === 3) return signedMastery(rng);
    if (rng() < 0.5) {
      const a = randInt(rng, -9, 9) || 4;
      const b = randInt(rng, 2, 12);
      const val = a - -b;
      const ans = String(val);
      return attachMentor(
        "subtract-negative",
        {
          prompt: `Evaluate $${a} - (-${b})$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(a - b), String(-(a + b)), String(val + 2)]),
          hint: "Subtracting a negative is the same as adding a positive.",
          steps: [
            `Rewrite $a - (-b)$ as $a + b$: $${a} + ${b}$.`,
            `$${a} + ${b} = ${val}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}-(-${b})`),
          {
            id: "subtracted-the-positive",
            answer: String(a - b),
            diagnosis: `The negative sign on $${b}$ was ignored, so the problem became $${a} - ${b}$. Subtracting a negative is adding: $${a} + ${b} = ${val}$.`,
          },
        ],
      );
    }
    const a = -randInt(rng, 2, 7);
    const b = -randInt(rng, 2, 7);
    const c = randInt(rng, 2, 9);
    const val = a * b - c;
    const ans = String(val);
    const negativeProduct = -(a * b) - c;
    return attachMentor(
      "negative-product-minus",
      {
        prompt: `Evaluate $(${a}) \\times (${b}) - ${c}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(negativeProduct), String(a * b + c), String(val - 2)]),
        hint: "Negative × negative = positive; do multiplication before subtraction.",
        steps: [
          `Multiply first (same signs give positive): $(${a}) \\times (${b}) = ${a * b}$.`,
          `Subtract: $${a * b} - ${c} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${a})*(${b})-${c}`),
        {
          id: "same-signs-as-negative",
          answer: String(negativeProduct),
          diagnosis: `A negative times a negative was treated as negative. The product $(${a}) \\times (${b})$ is $${a * b}$, and then $${c}$ is subtracted.`,
        },
      ],
    );
  },

  // TIER 3
  "ratios-rates": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["ratios-rates"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["ratios-rates"].mastery(rng);
    const rate = randInt(rng, 12, 28);
    const hours = randInt(rng, 3, 7);
    const pay = rate * hours;
    const ans = String(rate);
    return attachMentor(
      "unit-rate-hourly",
      {
        prompt: `You earn $\\$${pay}$ for $${hours}$ hours of work. What is your hourly rate in dollars?`,
        answer: ans,
        acceptableAnswers: [ans, `$${ans}`],
        choices: makeChoices(rng, ans, [String(rate + 2), String(rate - 2), String(pay - hours)]),
        hint: "Unit rate = total dollars ÷ total hours.",
        steps: [
          `Divide total pay by hours: $${pay} \\div ${hours}$.`,
          `Hourly rate $= \\$${rate}$ per hour.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${pay}/${hours}`),
        {
          id: "subtracted-instead-of-divided",
          answer: String(pay - hours),
          diagnosis:
            "The hours were subtracted from the pay. A unit rate divides the total dollars by the hours, which gives the hourly rate.",
        },
      ],
    );
  },

  proportions: (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["proportions"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["proportions"].mastery(rng);
    const a = randInt(rng, 2, 7);
    let b = randInt(rng, 3, 9);
    while (b === a) b = randInt(rng, 3, 9);
    const k = randInt(rng, 2, 6);
    const d = b * k;
    const c = a * k;
    const ans = String(c);
    return attachMentor(
      "solve-proportion-scale",
      {
        prompt: `Solve for $x$: $\\frac{${a}}{${b}} = \\frac{x}{${d}}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(a + (d - b)), String(a * b), String(c + k)]),
        hint: `Find what $${b}$ is multiplied by to reach $${d}$, then do the same to $${a}$.`,
        steps: [
          `$${d} \\div ${b} = ${k}$, so the denominator scaled by $${k}$.`,
          `Multiply the top by $${k}$: $x = ${a} \\times ${k} = ${c}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*${k}`),
        {
          id: "added-the-scale-gap",
          answer: String(a + (d - b)),
          diagnosis:
            "The gap between the two denominators was added to the numerator. Both parts of the ratio scale by the same factor, so multiply the numerator by that factor.",
        },
      ],
    );
  },

  "percent-basics": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["percent-basics"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["percent-basics"].mastery(rng);
    const pct = pick(rng, [10, 15, 20, 25, 30, 40, 50, 75]);
    const whole = pick(rng, [40, 60, 80, 120, 160, 200, 240]);
    const part = (pct * whole) / 100;
    const ans = String(part);
    return attachMentor(
      "percent-of-whole",
      {
        prompt: `What is $${pct}\\%$ of $${whole}$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(part + 10), String(Math.round(whole / pct)), String(whole - part || part + 5)]),
        hint: `Convert $${pct}\\%$ to $${(pct / 100).toFixed(2)}$ and multiply by $${whole}$.`,
        steps: [
          `$${pct}\\% = \\frac{${pct}}{100} = ${(pct / 100).toFixed(2)}$.`,
          `$${(pct / 100).toFixed(2)} \\times ${whole} = ${part}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: {
          kind: "tape-diagram",
          whole: String(whole),
          segments: [
            { size: pct, label: `${pct}%` },
            { size: 100 - pct, label: `${100 - pct}%` },
          ],
        },
      },
      [
        unevaluatedIntegerSlip(`(${pct}/100)*${whole}`),
        {
          id: "percent-as-multiplier",
          answer: String(pct * whole),
          diagnosis: `The percent was used as a whole-number factor. $${pct}\\%$ means $${pct}/100$, so $${pct}\\%$ of $${whole}$ is $${part}$, not $${pct} \\times ${whole}$.`,
        },
        {
          id: "percent-shifted-decimal",
          answer: String(part * 10),
          diagnosis: `The decimal point moved one place too far. $${pct}\\%$ of $${whole}$ is $${part}$. Ten times that result is $${part * 10}$.`,
        },
      ],
    );
  },

  "percent-change": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["percent-change"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["percent-change"].mastery(rng);
    const price = pick(rng, [40, 50, 60, 80, 100, 120, 200]);
    const disc = pick(rng, [10, 15, 20, 25, 30]);
    const discount = (price * disc) / 100;
    const sale = price - discount;
    const ans = String(sale);
    return attachMentor(
      "percent-discount",
      {
        prompt: `A $\\$${price}$ item is $${disc}\\%$ off. What is the sale price?`,
        answer: ans,
        acceptableAnswers: [ans, `$${ans}`],
        choices: makeChoices(rng, ans, [String(discount), String(price - disc), String(price + discount)]),
        hint: `Find $${disc}\\%$ of $${price}$, then subtract it from $${price}$.`,
        steps: [
          `Discount amount $= ${disc}\\% \\text{ of } ${price} = ${discount}$.`,
          `Sale price $= ${price} - ${discount} = \\$${sale}$.`,
        ],
        formatConstraint: "evaluated-decimal",
      },
      [
        unevaluatedDecimalSlip(`${price}-${discount}`),
        {
          id: "reported-discount-amount",
          answer: String(discount),
          diagnosis: `That is the discount, not the sale price. $${disc}\\%$ of $${price}$ is $${discount}$. Subtract it from $${price}$ to get $${sale}$.`,
        },
        {
          id: "increased-by-the-percent",
          answer: String(price + discount),
          diagnosis: `The discount was added instead of subtracted. $${disc}\\%$ off means $${price} - ${discount} = ${sale}$.`,
        },
      ],
    );
  },

  "word-problem-modeling": (rng, difficulty) => {
    if (difficulty === 1) return foundationsRamps["word-problem-modeling"].warmup(rng);
    if (difficulty === 3) return foundationsRamps["word-problem-modeling"].mastery(rng);
    const speed = pick(rng, [45, 50, 55, 60, 65]);
    const h1 = pick(rng, [2, 3]);
    const h2 = pick(rng, [4, 5, 6]);
    const d1 = speed * h1;
    const d2 = speed * h2;
    const ans = String(d2);
    return attachMentor(
      "constant-rate-scaling",
      {
        prompt: `A delivery van drives $${d1}$ miles in $${h1}$ hours. At that same constant speed, how many miles does it travel in $${h2}$ hours?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(d1 + h2 * 10), String(d2 - speed), String(d2 + speed)]),
        hint: "Find the speed in miles per 1 hour first, then multiply by the new hours.",
        steps: [
          `Unit speed $= ${d1} \\div ${h1} = ${speed}$ mph.`,
          `Distance in $${h2}$ hours $= ${speed} \\times ${h2} = ${d2}$ miles.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${d1}/${h1}*${h2}`),
        {
          id: "reused-original-distance",
          answer: String(d1),
          diagnosis:
            "The original distance was reused without scaling to the new time. First divide distance by the original hours to get the speed, then multiply by the new hours.",
        },
        {
          id: "scaled-distance-by-new-hours",
          answer: String(d1 * h2),
          diagnosis:
            "The original distance was multiplied directly by the new hours. Divide by the original hours first to find the unit speed, then multiply by the new hours.",
        },
      ],
    );
  },

  // TIER 4
  "exponents-roots": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["exponents-roots"].warmup(rng);
    if (difficulty === 3) return algebraRamps["exponents-roots"].mastery(rng);
    const base = randInt(rng, 2, 5);
    const exp = base <= 3 ? 3 : 2;
    const rootBase = randInt(rng, 4, 11);
    const sq = rootBase * rootBase;
    const pVal = Math.pow(base, exp);
    const total = pVal + rootBase;
    const ans = String(total);
    return attachMentor(
      "power-plus-sqrt",
      {
        prompt: `Evaluate $${base}^${exp} + \\sqrt{${sq}}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(base * exp + rootBase), String(pVal + sq), String(total + 2)]),
        hint: `Compute the power $${base}^${exp}$ and find what squared equals $${sq}$.`,
        steps: [
          `$${base}^${exp} = ${pVal}$.`,
          `$\\sqrt{${sq}} = ${rootBase}$ because $${rootBase}^2 = ${sq}$.`,
          `Add: $${pVal} + ${rootBase} = ${total}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${base}^${exp}+sqrt(${sq})`),
        {
          id: "multiplied-base-by-exponent",
          answer: String(base * exp + rootBase),
          diagnosis: `The base was multiplied by the exponent. $${base}^${exp}$ means $${base}$ used as a factor $${exp}$ times, which is $${pVal}$, not $${base * exp}$.`,
        },
        {
          id: "added-the-radicand",
          answer: String(pVal + sq),
          diagnosis: `The number inside the square root was added. $\\sqrt{${sq}}$ is $${rootBase}$, because $${rootBase}^2 = ${sq}$.`,
        },
      ],
    );
  },

  "scientific-notation": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["scientific-notation"].warmup(rng);
    if (difficulty === 3) return algebraRamps["scientific-notation"].mastery(rng);
    const a = randInt(rng, 12, 89) / 10;
    const n = randInt(rng, 2, 4);
    const val = Math.round(a * Math.pow(10, n));
    const ans = String(val);
    return attachMentor(
      "sci-notation-expand",
      {
        prompt: `Write $${a} \\times 10^${n}$ as a standard whole number.`,
        answer: ans,
        acceptableAnswers: [ans, val.toLocaleString("en-US")],
        choices: makeChoices(rng, ans, [String(val * 10), String(val / 10), String(Math.round(a * n * 10))]),
        hint: `Move the decimal point $${n}$ places to the right.`,
        steps: [
          `Start at $${a}$ and shift the decimal $${n}$ steps right (padding zeros as needed).`,
          `$${a} \\times 10^${n} = ${val.toLocaleString("en-US")}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*10^${n}`),
        {
          id: "shifted-one-extra-place",
          answer: String(val * 10),
          diagnosis:
            "The decimal moved one place too far. Count the exponent on ten carefully so you shift only that many places to the right.",
        },
        {
          id: "shifted-one-fewer-place",
          answer: String(val / 10),
          diagnosis:
            "The decimal stopped one place early. Count the exponent on ten carefully so you shift exactly that many places to the right.",
        },
      ],
    );
  },

  "algebra-expressions": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["algebra-expressions"].warmup(rng);
    if (difficulty === 3) return algebraRamps["algebra-expressions"].mastery(rng);
    const a = randInt(rng, 2, 6);
    const b = randInt(rng, 1, 9);
    const x = randInt(rng, 2, 7);
    const add = rng() < 0.5;
    const val = add ? a * x + b : a * x - b;
    const sign = add ? "+" : "-";
    const ans = String(val);
    const skipped = String(a + x + (add ? b : -b));
    return attachMentor(
      add ? "eval-add" : "eval-subtract",
      {
        prompt: `Evaluate $${a}x ${sign} ${b}$ when $x = ${x}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [skipped, String(add ? a * x - b : a * x + b), String(val + a)]),
        hint: `Plug $${x}$ in for $x$, multiply by $${a}$ first, then ${add ? "add" : "subtract"} $${b}$.`,
        steps: [
          `Substitute $x = ${x}$: $${a}(${x}) ${sign} ${b}$.`,
          `Multiply: $${a * x} ${sign} ${b} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*${x}${sign}${b}`),
        {
          id: "skipped-multiplication",
          answer: skipped,
          diagnosis:
            "Multiplication comes before addition or subtraction. Multiply the coefficient by the substituted value of $x$ instead of adding them.",
        },
        {
          id: "forgot-the-constant",
          answer: String(a * x),
          diagnosis: `Multiplying the coefficient and $x$ is only the first step. Finish by ${add ? "adding" : "subtracting"} the constant term.`,
        },
      ],
    );
  },

  "like-terms-distributive": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["like-terms-distributive"].warmup(rng);
    if (difficulty === 3) return algebraRamps["like-terms-distributive"].mastery(rng);
    const k = randInt(rng, 2, 5);
    const a = randInt(rng, 2, 4);
    const b = randInt(rng, 1, 5);
    const c = randInt(rng, 2, 9);
    const coeff = k * a;
    const constant = c - k * b;
    const ans = formatLinear(coeff, constant);
    const forgotSecond = formatLinear(coeff, c - b);
    return attachMentor(
      "distribute-linear",
      {
        prompt: `Simplify $${k}(${a}x - ${b}) + ${c}$.`,
        answer: ans,
        acceptableAnswers: [ans, ans.replace(/\s+/g, "")],
        choices: makeChoices(rng, ans, [
          forgotSecond,
          formatLinear(k + a, constant),
          formatLinear(coeff, constant >= 0 ? -(constant + 2) : Math.abs(constant)),
        ]),
        hint: `Distribute $${k}$ to both terms inside the parentheses, then combine the constant numbers.`,
        steps: [
          `Distribute $${k}$: $${k * a}x - ${k * b} + ${c}$.`,
          `Combine constants ($-${k * b} + ${c} = ${constant}$): $${ans}$.`,
        ],
      },
      [
        {
          id: "forgot-distribute-second-term",
          answer: forgotSecond,
          diagnosis: `The $${k}$ outside the parentheses has to multiply every term inside, not only the first. It reached $${a}x$, but $${b}$ was left alone, so the constant missed a factor of $${k}$.`,
        },
      ],
    );
  },

  "integer-exponents": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["integer-exponents"].warmup(rng);
    if (difficulty === 3) return algebraRamps["integer-exponents"].mastery(rng);
    const p = randInt(rng, 3, 6);
    const q = randInt(rng, 2, 5);
    const r = randInt(rng, 1, p + q - 1);
    const net = p + q - r;
    const ans = String(net);
    const multiplied = String(p * q - r);
    return attachMentor(
      "exponent-laws",
      {
        prompt: `Simplify $\\frac{x^{${p}} \\cdot x^{${q}}}{x^{${r}}}$ as $x^n$. What is $n$?`,
        answer: ans,
        acceptableAnswers: [ans, `n = ${ans}`, `x^${ans}`],
        choices: makeChoices(rng, ans, [multiplied, String(p + q + r), String(net + 1)]),
        hint: "Multiplying matching bases adds exponents; dividing subtracts exponents.",
        steps: [
          `Numerator: $x^{${p}} \\cdot x^{${q}} = x^{${p}+${q}} = x^{${p + q}}$.`,
          `Divide by $x^{${r}}$: $x^{${p + q}-${r}} = x^{${net}}$, so $n = ${net}$.`,
        ],
        formatConstraint: "evaluated-exponent",
      },
      [
        uncombinedExponentSlip(`${p}+${q}-${r}`),
        {
          id: "multiplied-exponents",
          answer: multiplied,
          diagnosis:
            "For a shared base, multiplying adds the exponents and dividing subtracts them. Multiplying the exponents treats the powers like factors and changes the degree.",
        },
      ],
    );
  },

  // TIER 5
  "one-step-equations": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["one-step-equations"].warmup(rng);
    if (difficulty === 3) return algebraRamps["one-step-equations"].mastery(rng);
    if (rng() < 0.5) {
      const x = randInt(rng, 3, 18);
      const b = randInt(rng, 4, 15);
      const rhs = x + b;
      const ans = String(x);
      const signFlip = String(rhs + b);
      return attachMentor(
        "one-step-add",
        {
          prompt: `Solve for $x$: $x + ${b} = ${rhs}$.`,
          answer: ans,
          acceptableAnswers: [ans, `x = ${ans}`],
          choices: makeChoices(rng, ans, [signFlip, String(x + 2), String(Math.abs(x - 2))]),
          hint: `Subtract $${b}$ from both sides to isolate $x$.`,
          steps: [
            `$x = ${rhs} - ${b} = ${x}$.`,
            `Check: $${x} + ${b} = ${rhs}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          {
            id: "expression-left-unevaluated",
            answer: `${rhs}-${b}`,
            diagnosis:
              "That difference equals the solution, but the subtraction is not finished yet. Compute the value as a single plain integer.",
          },
          {
            id: "sign-flip-across-equals",
            answer: signFlip,
            diagnosis:
              "Moving the constant across the equals sign has to flip its sign. Adding it onto the right side keeps the original operation, so $x$ comes out too large.",
          },
        ],
      );
    }
    const a = randInt(rng, 3, 9);
    const x = randInt(rng, 2, 12);
    const rhs = a * x;
    const ans = String(x);
    const multiplied = String(rhs * a);
    return attachMentor(
      "one-step-multiply",
      {
        prompt: `Solve for $x$: $${a}x = ${rhs}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [multiplied, String(rhs - a), String(x + 1)]),
        hint: `Divide both sides by $${a}$.`,
        steps: [
          `$x = ${rhs} \\div ${a} = ${x}$.`,
          `Check: $${a}(${x}) = ${rhs}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "expression-left-unevaluated",
          answer: `${rhs}/${a}`,
          diagnosis:
            "That quotient equals the solution, but the division is not finished yet. Reduce it to a single plain integer.",
        },
        {
          id: "multiplied-instead-of-divided",
          answer: multiplied,
          diagnosis:
            "Both sides should be divided by the coefficient of $x$. Multiplying by that coefficient again repeats the original operation instead of isolating $x$.",
        },
      ],
    );
  },

  "two-step-equations": (rng, difficulty) => {
    if (difficulty === 1) return twoStepWarmup(rng);
    if (difficulty === 3) return twoStepMastery(rng);
    const a = randInt(rng, 2, 6);
    const x = randInt(rng, 2, 10);
    const b = randInt(rng, 2, 11);
    const add = rng() < 0.5;
    const rhs = add ? a * x + b : a * x - b;
    const sign = add ? "+" : "-";
    const ans = String(x);
    const signFlip = formatQuotient(add ? rhs + b : rhs - b, a);
    return attachMentor(
      add ? "two-step-add" : "two-step-subtract",
      {
        prompt: `Solve for $x$: $${a}x ${sign} ${b} = ${rhs}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [signFlip, String(x + 2), String(x + 3)]),
        hint: `First ${add ? "subtract" : "add"} $${b}$ on both sides, then divide by $${a}$.`,
        steps: [
          `${add ? "Subtract" : "Add"} $${b}$: $${a}x = ${a * x}$.`,
          `Divide by $${a}$: $x = ${x}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "expression-left-unevaluated",
          answer: add ? `(${rhs}-${b})/${a}` : `(${rhs}+${b})/${a}`,
          diagnosis:
            "That quotient equals the solution, but the arithmetic is not finished yet. Undo the constant and divide to write a single plain integer.",
        },
        {
          id: "sign-flip-across-equals",
          answer: signFlip,
          diagnosis: `The constant term has to flip its sign when it crosses the equals sign. Since the equation ${add ? "adds" : "subtracts"} that constant, undo it by ${add ? "subtracting" : "adding"} it before dividing.`,
        },
      ],
    );
  },

  "multi-step-equations": (rng, difficulty) => {
    if (difficulty === 1) return multiStepWarmup(rng);
    if (difficulty === 3) return multiStepMastery(rng);
    const a = randInt(rng, 4, 8);
    const c = randInt(rng, 1, a - 2);
    const x = randInt(rng, 2, 9);
    const b = randInt(rng, 1, 9);
    const d = (a - c) * x - b;
    const rhsExpr = formatLinear(c, d);
    const ans = String(x);
    const signFlip = formatQuotient(d - b, a - c);
    return attachMentor(
      "multi-step-both-sides",
      {
        prompt: `Solve for $x$: $${a}x - ${b} = ${rhsExpr}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [signFlip, String(x + 2), String(x + 1)]),
        hint: `Subtract $${c}x$ from both sides first so all $x$-terms sit on the left.`,
        steps: [
          `Subtract $${c}x$: $${a - c}x - ${b} = ${d}$.`,
          `Add $${b}$: $${a - c}x = ${(a - c) * x}$.`,
          `Divide by $${a - c}$: $x = ${x}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "expression-left-unevaluated",
          answer: `(${d}+${b})/${a - c}`,
          diagnosis:
            "That quotient equals the solution, but the arithmetic is not finished yet. Combine the constants and divide by the net $x$-coefficient to write one plain integer.",
        },
        {
          id: "sign-flip-across-equals",
          answer: signFlip,
          diagnosis:
            "Once the $x$-terms are gathered on one side, the subtracted constant still has to flip its sign when it crosses the equals sign. Subtracting it again keeps the minus and shifts $x$.",
        },
      ],
    );
  },

  "linear-inequalities": (rng, difficulty) => {
    if (difficulty === 1) return inequalityWarmup(rng);
    if (difficulty === 3) return inequalityMastery(rng);
    const neg = rng() < 0.55;
    const a = randInt(rng, 2, 5);
    const bound = randInt(rng, -5, 6);
    if (!neg) {
      const c = randInt(rng, 1, 7);
      const rhs = a * bound + c;
      const ans = `x > ${bound}`;
      const signFlip = `x > ${formatQuotient(rhs + c, a)}`;
      return attachMentor(
        "inequality-positive",
        {
          prompt: `Solve the inequality: $${a}x + ${c} > ${rhs}$.`,
          answer: ans,
          acceptableAnswers: [ans, `x>${bound}`],
          choices: makeChoices(rng, ans, [signFlip, `x < ${bound}`, `x >= ${bound}`]),
          hint: "Solve like an equation; dividing by a positive number keeps > pointing the same way.",
          steps: [
            `Subtract $${c}$: $${a}x > ${a * bound}$.`,
            `Divide by $+${a}$: $x > ${bound}$.`,
          ],
        },
        [
          {
            id: "sign-flip-across-equals",
            answer: signFlip,
            diagnosis: `The added $${c}$ has to flip its sign when it crosses the equals sign. Subtract $${c}$ before dividing. Adding it instead moves the boundary the wrong way.`,
          },
        ],
      );
    }
    const rhs = -a * bound;
    const ans = `x >= ${bound}`;
    const forgotFlip = `x <= ${bound}`;
    const altBound1 = bound === 0 ? 1 : -bound;
    const altBound2 = bound === 0 ? -1 : -bound;
    return attachMentor(
      "inequality-negative",
      {
        prompt: `Solve the inequality: $-${a}x \\le ${rhs}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x>=${bound}`, `x ≥ ${bound}`],
        choices: makeChoices(rng, ans, [
          forgotFlip,
          `x >= ${altBound1}`,
          `x <= ${altBound2}`,
          `x > ${bound + 1}`,
        ]),
        hint: `Dividing both sides by negative $-${a}$ flips $\\le$ to $\\ge$.`,
        steps: [
          `Divide both sides by $-${a}$ and flip the sign from $\\le$ to $\\ge$.`,
          `$x \\ge ${rhs} \\div (-${a}) \\implies x \\ge ${bound}$.`,
        ],
      },
      [
        {
          id: "forgot-inequality-flip",
          answer: forgotFlip,
          diagnosis: `Dividing by $-${a}$ divides by a negative number, which flips the inequality. $\\le$ should become $\\ge$. The sign was left unchanged, so the solution points the wrong way.`,
        },
      ],
    );
  },

  "slope-intercept": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["slope-intercept"].warmup(rng);
    if (difficulty === 3) return algebraRamps["slope-intercept"].mastery(rng);
    const x1 = randInt(rng, 0, 3);
    const run = randInt(rng, 2, 4);
    const m = randInt(rng, 2, 5);
    const y1 = randInt(rng, 1, 5);
    const x2 = x1 + run;
    const y2 = y1 + m * run;
    const ans = String(m);
    const rise = y2 - y1;
    const swapped = formatFrac(run, rise);
    return attachMentor(
      "slope-two-points",
      {
        prompt: `Find the slope $m$ of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
        answer: ans,
        acceptableAnswers: [ans, `m = ${ans}`],
        choices: makeChoices(rng, ans, [swapped, String(run), String(m + 1)]),
        hint: "Slope = (change in y) ÷ (change in x).",
        steps: [
          `Rise $= ${y2} - ${y1} = ${rise}$.`,
          `Run $= ${x2} - ${x1} = ${run}$.`,
          `Slope $m = \\frac{${rise}}{${run}} = ${m}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: coordinateFigure(
          [
            { x: x1, y: y1, label: `(${x1}, ${y1})` },
            { x: x2, y: y2, label: `(${x2}, ${y2})` },
          ],
          [{ x1, y1, x2, y2 }],
        ),
      },
      [
        unevaluatedIntegerSlip(`${rise}/${run}`),
        {
          id: "swapped-rise-run",
          answer: swapped,
          diagnosis:
            "Slope is rise over run: the vertical change in $y$ divided by the horizontal change in $x$. This answer divides run by rise, so the fraction is upside down.",
        },
      ],
    );
  },

  "linear-systems": (rng, difficulty) => {
    if (difficulty === 1) return algebraRamps["linear-systems"].warmup(rng);
    if (difficulty === 3) return algebraRamps["linear-systems"].mastery(rng);
    const x = randInt(rng, 2, 9);
    const y = randInt(rng, 1, 7);
    const sum = x + y;
    const diff = x - y;
    const ans = String(x);
    return attachMentor(
      "system-add",
      {
        prompt: `Solve the system: $x + y = ${sum}$ and $x - y = ${diff}$. What is $x$?`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(y), String(sum - diff), String(x + 1)]),
        hint: "Add the two equations together so $+y$ and $-y$ cancel.",
        steps: [
          `Add both equations: $(x + x) + (y - y) = ${sum} + (${diff})$.`,
          `$2x = ${2 * x} \\implies x = ${x}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: coordinateFigure(
          [{ x, y }],
          [
            { x1: x - 2, y1: y + 2, x2: x + 2, y2: y - 2, tone: "accent" },
            { x1: x - 2, y1: y - 2, x2: x + 2, y2: y + 2, tone: "ink" },
          ],
          "crossing",
        ),
      },
      [
        unevaluatedIntegerSlip(`(${sum}+(${diff}))/2`),
        {
          id: "solved-for-the-other-variable",
          answer: String(y),
          diagnosis:
            "Adding the two equations cancels $y$ and leaves $x$. This value is $y$, and the question asks for $x$.",
        },
        {
          id: "reported-the-right-hand-sum",
          answer: String(sum),
          diagnosis:
            "That is the right-hand sum from the first equation, not the value of $x$. Add both equations to eliminate $y$ and obtain twice $x$, then halve that total.",
        },
      ],
    );
  },

  // TIER 6
  "perimeter-area": (rng, difficulty) => {
    if (difficulty === 1) return geometryRamps["perimeter-area"].warmup(rng);
    if (difficulty === 3) return geometryRamps["perimeter-area"].mastery(rng);
    const isTri = rng() < 0.45;
    if (!isTri) {
      const l = randInt(rng, 5, 14);
      const w = randInt(rng, 3, 9);
      const area = l * w;
      const ans = String(area);
      const perimeter = String(2 * (l + w));
      return attachMentor(
        "rectangle-area",
        {
          prompt: `A rectangle is $${l}$ cm long and $${w}$ cm wide. What is its area in $\\text{cm}^2$?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [perimeter, String(l + w), String(area + l)]),
          hint: "Area of a rectangle = length × width.",
          steps: [
            `$A = l \\times w = ${l} \\times ${w}$.`,
            `Area $= ${area}\\text{ cm}^2$.`,
          ],
          diagram: { kind: "rectangle", w: l, h: w },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${l}*${w}`),
          {
            id: "perimeter-instead-of-area",
            answer: perimeter,
            diagnosis:
              "That total is the perimeter, the distance around the outside. Area is length times width, the space inside the rectangle.",
          },
        ],
      );
    }
    const b = randInt(rng, 3, 9) * 2;
    const h = randInt(rng, 3, 11);
    const area = (b * h) / 2;
    const ans = String(area);
    const fullRectangle = String(b * h);
    return attachMentor(
      "triangle-area",
      {
        prompt: `Find the area of a triangle with base $${b}$ and height $${h}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [fullRectangle, String(b + h), String(area + b)]),
        hint: "Triangle area is half of base × height.",
        steps: [
          `$A = \\frac{1}{2}bh = \\frac{1}{2}(${b})(${h})$.`,
          `$A = ${b / 2} \\times ${h} = ${area}$.`,
        ],
        diagram: { kind: "triangle", sides: { base: String(b) }, altitude: String(h) },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${b}*${h}/2`),
        {
          id: "forgot-triangle-half",
          answer: fullRectangle,
          diagnosis:
            "This is the full base times height, which is the rectangle around the triangle. Triangle area is half of that.",
        },
      ],
    );
  },

  circles: (rng, difficulty) => {
    if (difficulty === 1) return geometryRamps.circles.warmup(rng);
    if (difficulty === 3) return geometryRamps.circles.mastery(rng);
    const r = randInt(rng, 3, 8);
    if (rng() < 0.5) {
      const area = Number((3.14 * r * r).toFixed(2));
      const ans = String(area);
      const usedDiameter = String(Number((3.14 * (2 * r) * (2 * r)).toFixed(2)));
      return attachMentor(
        "circle-area",
        {
          prompt: `Find the area of a circle with radius $r = ${r}$ (use $\\pi \\approx 3.14$).`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [
            usedDiameter,
            String(Number((2 * 3.14 * r).toFixed(2))),
            String(Number((3.14 * r).toFixed(2))),
          ]),
          hint: "Use $A = \\pi r^2$: square the radius FIRST, then multiply by $3.14$.",
          steps: [
            `$r^2 = ${r}^2 = ${r * r}$.`,
            `$A = 3.14 \\times ${r * r} = ${area}$.`,
          ],
          diagram: { kind: "circle", radius: r, label: "area" },
          formatConstraint: "evaluated-decimal",
        },
        [
          unevaluatedDecimalSlip(`3.14*${r}*${r}`),
          {
            id: "diameter-instead-of-radius",
            answer: usedDiameter,
            diagnosis: `Area squares the radius $${r}$, not the diameter $${2 * r}$. Squaring the diameter makes the area four times too large.`,
          },
        ],
      );
    }
    const circ = Number((2 * 3.14 * r).toFixed(2));
    const ans = String(circ);
    const usedDiameter = Number((2 * 3.14 * (2 * r)).toFixed(2));
    const areaValue = Number((3.14 * r * r).toFixed(2));
    const diameterAnswer = String(usedDiameter);
    const diameterMistakes: MistakePattern[] = [
      unevaluatedDecimalSlip(`2*3.14*${r}`),
      {
        id: "diameter-instead-of-radius",
        answer: diameterAnswer,
        diagnosis: `Circumference uses the radius $${r}$ in $2\\pi r$. The diameter is $${2 * r}$. Using the diameter in place of the radius doubles the circumference.`,
      },
    ];
    return attachMentor(
      "circle-circumference",
      {
        prompt: `Find the circumference of a circle with radius $r = ${r}$ (use $\\pi \\approx 3.14$).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [
          diameterAnswer,
          String(areaValue),
          String(Number((3.14 * r).toFixed(2))),
        ]),
        hint: "Circumference $C = 2\\pi r = 2 \\times 3.14 \\times r$.",
        steps: [
          `Diameter $= 2 \\times ${r} = ${2 * r}$.`,
          `$C = 3.14 \\times ${2 * r} = ${circ}$.`,
        ],
        diagram: { kind: "circle", radius: r, highlight: "arc", label: "circumference" },
        formatConstraint: "evaluated-decimal",
      },
      diameterMistakes,
    );
  },

  "angles-triangles": (rng, difficulty) => {
    if (difficulty === 1) return geometryRamps["angles-triangles"].warmup(rng);
    if (difficulty === 3) return geometryRamps["angles-triangles"].mastery(rng);
    const a1 = randInt(rng, 25, 75);
    const a2 = randInt(rng, 30, 80);
    const a3 = 180 - a1 - a2;
    const ans = String(a3);
    const fullTurn = String(360 - a1 - a2);
    return attachMentor(
      "triangle-third-angle",
      {
        prompt: `Two angles of a triangle measure $${a1}^\\circ$ and $${a2}^\\circ$. What is the third angle in degrees?`,
        answer: ans,
        acceptableAnswers: [ans, `${ans}°`],
        choices: makeChoices(rng, ans, [fullTurn, String(a1 + a2), String(90 - a1)]),
        hint: "All three angles of any triangle add up to $180^\\circ$.",
        steps: [
          `Known sum: $${a1} + ${a2} = ${a1 + a2}^\\circ$.`,
          `Third angle $= 180 - ${a1 + a2} = ${a3}^\\circ$.`,
        ],
        diagram: { kind: "triangle", angles: { left: `${a1}°`, right: `${a2}°`, top: "?" } },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`180-${a1}-${a2}`),
        {
          id: "full-turn-instead-of-triangle",
          answer: fullTurn,
          diagnosis:
            "The interior angles of a triangle add to $180^\\circ$. Subtracting the known angles from $360^\\circ$ uses a full turn, so the result is not the missing interior angle.",
        },
      ],
    );
  },

  "pythagorean-theorem": (rng, difficulty) => {
    if (difficulty === 1) return geometryRamps["pythagorean-theorem"].warmup(rng);
    if (difficulty === 3) return geometryRamps["pythagorean-theorem"].mastery(rng);
    const triples: [number, number, number][] = [
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 15, 17],
      [9, 12, 15],
    ];
    const [a, b, c] = pick(rng, triples);
    if (rng() < 0.6) {
      const ans = String(c);
      const addedLegs = String(a + b);
      return attachMentor(
        "pythagorean-hypotenuse",
        {
          prompt: `A right triangle has legs $a = ${a}$ and $b = ${b}$. Find the hypotenuse $c$.`,
          answer: ans,
          acceptableAnswers: [ans, `c = ${ans}`],
          choices: makeChoices(rng, ans, [addedLegs, String(c + 2), String(a * a + b * b)]),
          hint: "Use $a^2 + b^2 = c^2$, then take the square root.",
          steps: [
            `$c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`,
            `$c = \\sqrt{${c * c}} = ${c}$.`,
          ],
          diagram: {
            kind: "right-triangle",
            adjacent: String(a),
            opposite: String(b),
            hypotenuse: "?",
          },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`sqrt(${a}*${a}+${b}*${b})`),
          {
            id: "added-legs",
            answer: addedLegs,
            diagnosis:
              "The legs were added. The Pythagorean relation adds the squares of the legs, then takes the square root. The hypotenuse is not the sum of the two sides.",
          },
        ],
      );
    }
    const ans = String(b);
    const subtracted = String(c - a);
    return attachMentor(
      "pythagorean-leg",
      {
        prompt: `A right triangle has one leg $a = ${a}$ and hypotenuse $c = ${c}$. Find the other leg $b$.`,
        answer: ans,
        acceptableAnswers: [ans, `b = ${ans}`],
        choices: makeChoices(rng, ans, [subtracted, String(b + 2), String(c + a)]),
        hint: "Solve $b^2 = c^2 - a^2$, then take the square root.",
        steps: [
          `$b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`,
          `$b = \\sqrt{${b * b}} = ${b}$.`,
        ],
        diagram: {
          kind: "right-triangle",
          adjacent: String(a),
          opposite: "?",
          hypotenuse: String(c),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`sqrt(${c}*${c}-${a}*${a})`),
        {
          id: "subtracted-lengths",
          answer: subtracted,
          diagnosis:
            "The side lengths were subtracted. The missing leg comes from $c^2 - a^2$, the difference of the squares, then a square root — not from $c - a$.",
        },
      ],
    );
  },

  "stats-probability": (rng, difficulty) => {
    if (difficulty === 1) return geometryRamps["stats-probability"].warmup(rng);
    if (difficulty === 3) return geometryRamps["stats-probability"].mastery(rng);
    if (rng() < 0.5) {
      const mean = randInt(rng, 6, 15);
      const d1 = randInt(rng, 1, 4);
      const d2 = randInt(rng, 2, 5);
      const vals = shuffle(rng, [mean - d1, mean + d1, mean - d2, mean + d2]);
      const sum = vals.reduce((s, v) => s + v, 0);
      const ans = String(mean);
      return attachMentor(
        "stats-mean-four",
        {
          prompt: `Find the mean (average) of: $${vals.join(", ")}$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(sum), String(mean + 1), String(mean - 1)]),
          hint: "Add all 4 numbers together, then divide by 4.",
          steps: [
            `Sum $= ${vals.join(" + ")} = ${sum}$.`,
            `Mean $= ${sum} \\div 4 = ${mean}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${sum}/4`),
          {
            id: "forgot-to-divide",
            answer: String(sum),
            diagnosis:
              "The numbers were added and the sum was left as the answer. The mean divides that sum by the count of numbers.",
          },
        ],
      );
    }
    const fav = randInt(rng, 2, 5);
    const other = randInt(rng, 3, 7);
    const total = fav + other;
    const ans = formatFrac(fav, total);
    const probDistractors = [
      formatFrac(other, total),
      formatFrac(fav, total + 1),
      formatFrac(fav + 1, total + 1),
      formatFrac(fav, other + 1),
      formatFrac(1, total),
    ].filter((c) => c.includes("/") && c !== ans);
    return attachMentor(
      "probability-simple",
      {
        prompt: `A bag has $${fav}$ green marbles and $${other}$ blue marbles. What is the probability of drawing a green marble (as a simplified fraction)?`,
        answer: ans,
        acceptableAnswers: [ans, `${fav}/${total}`],
        choices: makeChoices(rng, ans, probDistractors),
        formatConstraint: "simplified-fraction",
        hint: "Probability = (green marbles) ÷ (total marbles).",
        steps: [
          `Total marbles $= ${fav} + ${other} = ${total}$.`,
          `$P(\\text{green}) = \\frac{${fav}}{${total}} = ${ans}$.`,
        ],
      },
      [
        {
          id: "complement-instead-of-event",
          answer: formatFrac(other, total),
          diagnosis: `That is the probability of blue, the other color. Green uses the $${fav}$ favorable marbles over all $${total}$ marbles.`,
        },
        {
          id: "part-to-part-odds",
          answer: formatFrac(fav, other),
          diagnosis: `Green was compared with blue, $${fav}$ to $${other}$. Probability compares favorable outcomes with the total, $${fav}/${total}$.`,
        },
      ],
    );
  },
  ...createDepthGenerators({
    randInt,
    pick,
    makeChoices,
    attachMentor,
    formatFrac,
    formatLinear,
  }),
  ...createUpperGenerators({
    randInt,
    pick,
    makeChoices,
    attachMentor,
    formatFrac,
    formatLinear,
  }),
  ...calcExpansionGenerators,
};

export const FORCED_PATTERN_NODE: Record<string, string> = {
  "place-value-expanded": "place-value",
  "equivalent-numerator": "fraction-meaning",
  "difference-quotient": "derivatives-power-chain",
  "canceled-limit": "limits-continuity",
  "ftc-both-bounds": "definite-integrals",
  "interval-extremum": "derivative-applications",
};

function finishProblem(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  draft: ProblemDraft,
): GeneratedProblem {
  return {
    ...draft,
    id:
      difficulty === undefined
        ? `${nodeId}-${seed.toString(36)}`
        : `${nodeId}-d${difficulty}-${seed.toString(36)}`,
    nodeId,
    targetSeconds: TARGET_SECONDS_BY_NODE[nodeId] ?? 24,
    ...(difficulty === undefined ? {} : { difficulty }),
  };
}

function generateUnfiltered(
  nodeId: string,
  seed: number,
  difficulty?: DifficultyLevel,
): GeneratedProblem {
  const fn = GENERATORS[nodeId];
  if (!fn) {
    throw new Error(`No generator registered for node "${nodeId}"`);
  }
  return finishProblem(nodeId, seed, difficulty, fn(createRng(seed), difficulty));
}

function generateForced(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  patternId: string,
): GeneratedProblem | null {
  if (FORCED_PATTERN_NODE[patternId] !== nodeId) return null;
  if (patternId === "difference-quotient") {
    return finishProblem(nodeId, seed, difficulty, buildDifferenceQuotient(createRng(seed)));
  }
  if (patternId === "canceled-limit") {
    return finishProblem(nodeId, seed, difficulty, buildCanceledLimit(createRng(seed)));
  }
  if (patternId === "ftc-both-bounds") {
    return finishProblem(nodeId, seed, difficulty, buildBothBoundsIntegral(createRng(seed)));
  }
  if (patternId === "interval-extremum") {
    return finishProblem(nodeId, seed, difficulty, buildIntervalExtremum(createRng(seed)));
  }
  const build = forcedFoundationDrafts[patternId as keyof typeof forcedFoundationDrafts];
  if (!build) return null;
  return finishProblem(nodeId, seed, difficulty, build(createRng(seed)));
}

/**
 * Walk up to 48 seeds at the requested difficulty until `patternId` appears.
 * Forced families are checked only after that walk misses. A still-unmatched
 * id returns the unfiltered problem.
 */
export function generatePinned(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  patternId: string,
): GeneratedProblem {
  const base = seed >>> 0;
  for (let i = 0; i < 48; i += 1) {
    const nextSeed = (base + i * 7919) >>> 0;
    const problem = generateUnfiltered(nodeId, nextSeed, difficulty);
    if (problem.patternId === patternId) return problem;
  }
  return generateForced(nodeId, base, difficulty, patternId) ?? generateUnfiltered(nodeId, base, difficulty);
}

export function generateProblem(
  nodeId: string,
  seed?: number,
  difficulty?: DifficultyLevel,
  patternId?: string,
): GeneratedProblem {
  const actualSeed = seed ?? Math.floor(Math.random() * 0xffffffff);
  if (patternId) return generatePinned(nodeId, actualSeed, difficulty, patternId);
  return generateUnfiltered(nodeId, actualSeed, difficulty);
}

export function generateProblemBatch(
  nodeId: string,
  count: number,
  seed?: number,
  difficulty?: DifficultyLevel,
): GeneratedProblem[] {
  const baseSeed = seed ?? Math.floor(Math.random() * 0xffffffff);
  const results: GeneratedProblem[] = [];
  const seenPrompts = new Set<string>();
  let offset = 0;

  while (results.length < count && offset < count * 8) {
    const p = generateProblem(nodeId, (baseSeed + offset * 7919) >>> 0, difficulty);
    offset++;
    if (!seenPrompts.has(p.prompt)) {
      seenPrompts.add(p.prompt);
      results.push(p);
    }
  }
  while (results.length < count) {
    results.push(generateProblem(nodeId, (baseSeed + offset * 104729) >>> 0, difficulty));
    offset++;
  }
  return results;
}

export function getRegisteredGeneratorIds(): string[] {
  return Object.keys(GENERATORS);
}
