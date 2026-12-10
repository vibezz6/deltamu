import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface UpperRampTools {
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

export interface UpperRamp {
  warmup: (rng: Rng) => ProblemDraft;
  mastery: (rng: Rng) => ProblemDraft;
}

function complexText(real: number, imag: number): string {
  const imagBody = Math.abs(imag) === 1 ? "i" : `${Math.abs(imag)}i`;
  if (real === 0) return imag < 0 ? `-${imagBody}` : imagBody;
  return `${real} ${imag < 0 ? "-" : "+"} ${imagBody}`;
}

function pair(x: number, y: number): string {
  return `(${x}, ${y})`;
}

function pmatrix(a: number, b: number, c: number, d: number): string {
  return `\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}`;
}

function radianLatex(rad: string): string {
  return rad.replaceAll("pi", "\\pi");
}

const RADIAN_DEGREE_DIAGNOSIS =
  "That is still the degree measure. Write the angle as a reduced fraction of a half turn.";

export function unreducedRadianSlip(answer: string): MistakePattern | null {
  const match = answer.match(/^(?:([1-9]\d*))?pi(?:\/([1-9]\d*))?$/);
  if (!match) return null;
  const coeff = match[1] ? Number(match[1]) : 1;
  const den = match[2] ? Number(match[2]) : 1;
  return {
    id: "radians-left-unreduced",
    answer: `${coeff * 2}pi/${den * 2}`,
    diagnosis: "That value matches, but it is not an exact radian measure in lowest terms.",
  };
}

const STRAIGHT_ANGLES = [
  { deg: 180, rad: "pi" },
  { deg: 360, rad: "2pi" },
] as const;

const OBTUSE_ANGLES = [
  { deg: 150, rad: "5pi/6" },
  { deg: 210, rad: "7pi/6" },
  { deg: 300, rad: "5pi/3" },
  { deg: 330, rad: "11pi/6" },
] as const;

const LENGTH_TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
] as const;

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one plain integer.",
  };
}

export function createUpperRamps(tools: UpperRampTools): Record<string, UpperRamp> {
  const { randInt, pick, makeChoices, attachMentor, formatLinear } = tools;

  function radicalWarmup(rng: Rng): ProblemDraft {
    const root = randInt(rng, 2, 12);
    const inside = root * root;
    const answer = String(root);
    return attachMentor(
      "radical-perfect-square",
      {
        prompt: `Simplify $\\sqrt{${inside}}$ to a whole number.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(inside), String(root + 1), String(root * 2)]),
        hint: "A whole-number square root is the number that multiplies by itself to make the inside.",
        steps: [
          `$${root}^2 = ${inside}$.`,
          `$\\sqrt{${inside}} = ${root}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`sqrt(${inside})`),
        {
          id: "reported-radicand",
          answer: String(inside),
          diagnosis:
            "The number inside the square root was left as the answer. Take the square root to find the whole number that multiplies by itself to make the radicand.",
        },
      ],
    );
  }

  function rationalMastery(rng: Rng): ProblemDraft {
    const p = randInt(rng, 2, 8);
    const answer = `x + ${p}`;
    const expanded = `x^2 + ${2 * p}x + ${p * p}`;
    return attachMentor(
      "rational-square-cancel",
      {
        prompt: `Simplify $\\dfrac{(x + ${p})^{2}}{x + ${p}}$ for $x \\neq -${p}$.`,
        answer,
        acceptableAnswers: [answer, `x+${p}`],
        choices: makeChoices(rng, answer, [`x - ${p}`, expanded, `${p}x + ${p}`, `x + ${p + 1}`]),
        formatConstraint: "canceled-quotient",
        hint: "A squared binomial is that binomial times itself. Cancel one shared factor.",
        steps: [
          `$(x + ${p})^{2} = (x + ${p})(x + ${p})$.`,
          `Cancel one factor of $x + ${p}$. The quotient is $${answer}$.`,
        ],
      },
      [
        {
          id: "rational-sign-flipped",
          answer: `x - ${p}`,
          diagnosis: `Canceling $x + ${p}$ leaves the same binomial, $x + ${p}$. The minus sign would belong to a difference, not this sum.`,
        },
        {
          id: "rational-left-expanded",
          answer: expanded,
          diagnosis: `That expands the numerator and stops. One factor of $x + ${p}$ still cancels with the denominator, leaving $${answer}$.`,
        },
        {
          id: "rational-left-uncanceled",
          answer: `(x + ${p})^2/(x + ${p})`,
          diagnosis: `One factor of $x + ${p}$ still cancels with the denominator, leaving no fraction bar or denominator of $1$.`,
        },
      ],
    );
  }

  function complexWarmup(rng: Rng): ProblemDraft {
    const k = randInt(rng, 2, 5);
    const real = randInt(rng, 1, 5);
    let imag = randInt(rng, 1, 5);
    if (k + real === k * real && k + imag === k * imag) imag += 1;
    const answer = complexText(k * real, k * imag);
    const added = complexText(k + real, k + imag);
    const forgotImag = complexText(k * real, imag);
    return attachMentor(
      "complex-scale",
      {
        prompt: `Write $${k}(${real} + ${imag}i)$ in the form $a + bi$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [
          added,
          forgotImag,
          complexText(k * real, k * imag + 1),
          complexText(real, imag),
        ]),
        hint: "A real multiplier scales the real part and the imaginary part.",
        steps: [
          `$${k} \\cdot ${real} = ${k * real}$ and $${k} \\cdot ${imag} = ${k * imag}$.`,
          `The product is $${answer}$.`,
        ],
        formatConstraint: "standard-complex",
      },
      [
        {
          id: "complex-left-unsimplified",
          answer: `${k}(${real} + ${imag}i)`,
          diagnosis: `The factor $${k}$ is still outside the parentheses. Distribute it across both the real and imaginary parts.`,
        },
        {
          id: "complex-added-scalar",
          answer: added,
          diagnosis: `The factor $${k}$ multiplies both parts. Adding it to $${real}$ and $${imag}$ is a different operation.`,
        },
        {
          id: "complex-scaled-real-only",
          answer: forgotImag,
          diagnosis: `The imaginary part is scaled by the same real factor. $${k} \\cdot ${imag}i = ${k * imag}i$, so the product is $${answer}$.`,
        },
      ],
    );
  }

  function complexMastery(rng: Rng): ProblemDraft {
    const real = randInt(rng, 1, 6);
    const imag = randInt(rng, 1, 6);
    const sum = real * real + imag * imag;
    const difference = real * real - imag * imag;
    const product = real * imag;
    const answer = String(sum);
    const second = difference === product ? sum + 1 : difference;
    return attachMentor(
      "complex-conjugate-product",
      {
        prompt: `Write $(${real} + ${imag}i)(${real} - ${imag}i)$ as a real number.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(product), String(second), String(real + imag), String(sum + imag)]),
        hint: "Conjugate factors give $a^2 - (bi)^2$. Replace $i^2$ with $-1$, which turns the last term positive.",
        steps: [
          `$(${real})^2 - (${imag}i)^2 = ${real * real} - ${imag * imag}i^2$.`,
          `$i^2 = -1$, so the product is $${real * real} + ${imag * imag} = ${sum}$.`,
        ],
        formatConstraint: "standard-complex",
      },
      [
        {
          id: "complex-multiplied-parts",
          answer: String(product),
          diagnosis: `Multiplying $${real}$ by $${imag}$ skips the rest of the distribution. The conjugate product is $${real}^2 + ${imag}^2 = ${sum}$.`,
        },
        {
          id: "complex-forgot-i-squared",
          answer: String(second),
          diagnosis: `$i^2 = -1$, so subtracting $(${imag}i)^2$ adds $${imag * imag}$. The product is $${sum}$, not $${difference}$.`,
        },
        {
          id: "complex-left-unsimplified",
          answer: `(${real} + ${imag}i)(${real} - ${imag}i)`,
          diagnosis:
            "That product or $i^2$ term is still unsimplified. Replace $i^2$ with $-1$ and combine into a single real number.",
        },
      ],
    );
  }

  function sequenceWarmup(rng: Rng): ProblemDraft {
    const start = randInt(rng, 1, 12);
    const difference = randInt(rng, 2, 9);
    const answer = start + difference;
    return attachMentor(
      "arithmetic-next",
      {
        prompt: `An arithmetic sequence starts at $${start}$ and adds $${difference}$ each step. What is the next term?`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), [
          String(start),
          String(start + 2 * difference),
          String(start * difference),
        ]),
        hint: "The next term is one difference past the start.",
        steps: [
          `One step adds $${difference}$.`,
          `$${start} + ${difference} = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${start}+${difference}`),
        {
          id: "arithmetic-skipped-a-step",
          answer: String(start + 2 * difference),
          diagnosis: `That adds the common difference twice. The next term is only one step past the starting value.`,
        },
      ],
    );
  }

  function sequenceMastery(rng: Rng): ProblemDraft {
    const start = randInt(rng, 1, 5);
    const count = randInt(rng, 3, 5);
    const power = 2 ** count;
    const answer = start * (power - 1);
    const last = start * 2 ** (count - 1);
    return attachMentor(
      "geometric-sum",
      {
        prompt: `A geometric sequence starts at $${start}$ and multiplies by $2$ each step. What is the sum of the first $${count}$ terms?`,
        answer: String(answer),
        acceptableAnswers: [String(answer)],
        choices: makeChoices(rng, String(answer), [String(last), String(start * count), String(power), String(answer + start)]),
        hint: "For ratio $2$, the sum of the first $n$ terms is $a(2^n - 1)$.",
        steps: [
          `$2^{${count}} - 1 = ${power - 1}$.`,
          `$S_{${count}} = ${start} \\cdot ${power - 1} = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${start}*(2^${count}-1)`),
        {
          id: "series-last-term-only",
          answer: String(last),
          diagnosis: `That finds only the last term instead of totaling the sequence. Add all of the first $${count}$ terms together using the geometric sum rule.`,
        },
        {
          id: "series-counted-terms",
          answer: String(start * count),
          diagnosis: `Multiplying the start by the number of terms treats the sequence as constant. Each term doubles, so total the growing powers with the geometric sum rule.`,
        },
      ],
    );
  }

  function radianWarmup(rng: Rng): ProblemDraft {
    const angle = pick(rng, STRAIGHT_ANGLES);
    const slipped = unreducedRadianSlip(angle.rad);
    const distractors = angle.deg === 180 ? ["180", "pi/2", "2pi"] : ["360", "pi", "pi/2"];
    return attachMentor(
      "straight-angle-radians",
      {
        prompt: `Convert $${angle.deg}^\\circ$ to radians. Write the exact value using $\\pi$.`,
        answer: angle.rad,
        acceptableAnswers: [angle.rad],
        choices: makeChoices(rng, angle.rad, distractors),
        hint: "A half turn is $\\pi$ radians, and a full turn is $2\\pi$.",
        steps: [
          `$${angle.deg} \\cdot \\pi / 180$ simplifies in lowest terms.`,
          `The exact radian measure is $${radianLatex(angle.rad)}$.`,
        ],
        formatConstraint: "exact-radian",
        diagram: {
          kind: "unit-circle",
          degrees: angle.deg,
          showLabels: false,
        },
      },
      [
        ...(slipped ? [slipped] : []),
        {
          id: "radians-used-degrees",
          answer: String(angle.deg),
          diagnosis: RADIAN_DEGREE_DIAGNOSIS,
        },
        {
          id: "radians-used-quarter-turn",
          answer: "pi/2",
          diagnosis: "A quarter turn is a right angle. This angle is a straight angle or a full turn.",
        },
      ],
    );
  }

  function radianMastery(rng: Rng): ProblemDraft {
    const angle = pick(rng, OBTUSE_ANGLES);
    const slipped = unreducedRadianSlip(angle.rad);
    return attachMentor(
      "obtuse-radians",
      {
        prompt: `Convert $${angle.deg}^\\circ$ to radians. Write the exact value using $\\pi$, such as $5\\pi/6$.`,
        answer: angle.rad,
        acceptableAnswers: [angle.rad],
        choices: makeChoices(rng, angle.rad, [String(angle.deg), "pi/6", "pi/3", "2pi"]),
        hint: "Multiply the degree measure by $\\pi / 180$ and reduce the fraction.",
        steps: [
          `$${angle.deg} / 180$ is the fraction of a half turn.`,
          `The exact radian measure is $${radianLatex(angle.rad)}$.`,
        ],
        formatConstraint: "exact-radian",
        diagram: {
          kind: "unit-circle",
          degrees: angle.deg,
          showLabels: false,
        },
      },
      [
        ...(slipped ? [slipped] : []),
        {
          id: "radians-used-degrees",
          answer: String(angle.deg),
          diagnosis: RADIAN_DEGREE_DIAGNOSIS,
        },
        {
          id: "radians-used-reference",
          answer: "pi/6",
          diagnosis: "That is a smaller reference angle. This turn needs a larger reduced fraction of a half turn.",
        },
      ],
    );
  }

  function compositionWarmup(rng: Rng): ProblemDraft {
    const shift = randInt(rng, 1, 8);
    const inner = randInt(rng, 1, 8);
    const total = shift + inner;
    const answer = formatLinear(1, total);
    const product = shift * inner === total ? total + inner : shift * inner;
    return attachMentor(
      "compose-shifts",
      {
        prompt: `Let $f(x) = ${formatLinear(1, shift)}$ and $g(x) = ${formatLinear(1, inner)}$. Write $f(g(x))$ as an expression in $x$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [
          formatLinear(1, shift),
          formatLinear(1, product),
          formatLinear(2, total),
          formatLinear(1, total + 1),
        ]),
        hint: "Substitute $g(x)$ into $f$. Both rules only add a constant, so the constants add.",
        steps: [
          `$f(g(x)) = (x + ${inner}) + ${shift}$.`,
          `$= ${answer}$.`,
        ],
      },
      [
        {
          id: "compose-left-outer",
          answer: formatLinear(1, shift),
          diagnosis: `That is $f(x)$ alone. Composition still adds the inner shift $${inner}$, so the constant is $${total}$.`,
        },
        {
          id: "compose-multiplied-shifts",
          answer: formatLinear(1, product),
          diagnosis: `The shifts add. $${shift} + ${inner} = ${total}$, so $f(g(x)) = ${answer}$.`,
        },
      ],
    );
  }

  function compositionMastery(rng: Rng): ProblemDraft {
    const slope = randInt(rng, 2, 4);
    const intercept = randInt(rng, 1, 6);
    const answer = formatLinear(slope * slope, slope * intercept + intercept);
    return attachMentor(
      "compose-twice",
      {
        prompt: `Let $f(x) = ${formatLinear(slope, intercept)}$. Write $f(f(x))$ as an expression in $x$.`,
        answer,
        acceptableAnswers: [answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [
          formatLinear(slope, intercept),
          formatLinear(slope * slope, intercept),
          formatLinear(slope * 2, intercept * 2),
          formatLinear(slope * slope, slope * intercept),
        ]),
        hint: "Feed $f(x)$ back into $f$. The slope is applied twice, and the constant is scaled and then added again.",
        steps: [
          `$f(f(x)) = ${slope}(${formatLinear(slope, intercept)}) + ${intercept}$.`,
          `$= ${slope * slope}x + ${slope * intercept} + ${intercept} = ${answer}$.`,
        ],
      },
      [
        {
          id: "compose-applied-once",
          answer: formatLinear(slope, intercept),
          diagnosis: `That is $f(x)$ itself. Applying $f$ a second time squares the slope and rebuilds the constant, giving $${answer}$.`,
        },
        {
          id: "compose-forgot-outer-constant",
          answer: formatLinear(slope * slope, slope * intercept),
          diagnosis: `The outer copy of $f$ still adds $${intercept}$ after scaling. The constant term is $${slope * intercept} + ${intercept}$.`,
        },
      ],
    );
  }

  function vectorWarmup(rng: Rng): ProblemDraft {
    const scalar = randInt(rng, 2, 5);
    const x = randInt(rng, 1, 5);
    const y = randInt(rng, 1, 5);
    const answer = pair(scalar * x, scalar * y);
    return attachMentor(
      "vector-scale",
      {
        prompt: `Multiply $\\langle ${x}, ${y} \\rangle$ by the scalar $${scalar}$. Write the result as an ordered pair $(x, y)$.`,
        answer,
        acceptableAnswers: [answer, `(${scalar * x},${scalar * y})`],
        choices: makeChoices(rng, answer, [
          pair(x, y),
          pair(scalar * x, y),
          pair(scalar + x, scalar + y),
          pair(scalar * y, scalar * x),
        ]),
        hint: "A scalar multiplies both components.",
        steps: [
          `First component: $${scalar} \\cdot ${x} = ${scalar * x}$.`,
          `Second component: $${scalar} \\cdot ${y} = ${scalar * y}$.`,
          `The scaled vector is $${answer}$.`,
        ],
        diagram: { kind: "vector", u: x, v: y, label: "u" },
      },
      [
        {
          id: "vector-left-unscaled",
          answer: pair(x, y),
          diagnosis: `That is the original vector. Multiplying by $${scalar}$ changes both components, giving $${answer}$.`,
        },
        {
          id: "vector-scaled-one-component",
          answer: pair(scalar * x, y),
          diagnosis: `The scalar multiplies the second component too. $${scalar} \\cdot ${y} = ${scalar * y}$, so the result is $${answer}$.`,
        },
      ],
    );
  }

  function vectorMastery(rng: Rng): ProblemDraft {
    const [x, y, length] = pick(rng, LENGTH_TRIPLES);
    const answer = String(length);
    return attachMentor(
      "vector-sum-length",
      {
        prompt: `Find the length of $\\langle ${x}, 0 \\rangle + \\langle 0, ${y} \\rangle$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(x + y), String(x * x + y * y), String(x), String(y)]),
        hint: "Add the vectors first. The sum is a right triangle, so the length is $\\sqrt{x^2 + y^2}$.",
        steps: [
          `The sum is $\\langle ${x}, ${y} \\rangle$.`,
          `$${x}^2 + ${y}^2 = ${length * length}$, and $\\sqrt{${length * length}} = ${length}$.`,
        ],
        diagram: {
          kind: "vector",
          u: x,
          v: 0,
          u2: 0,
          v2: y,
          label: "u",
          label2: "v",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`sqrt(${x}^2+${y}^2)`),
        {
          id: "vector-added-components",
          answer: String(x + y),
          diagnosis:
            "Adding the components skips the Pythagorean step. Square each component of the summed vector, add those squares, and take the square root.",
        },
        {
          id: "vector-length-unsquared-root",
          answer: String(x * x + y * y),
          diagnosis:
            "That is the sum of the squared components before taking the square root. Take the square root of that sum to find the vector length.",
        },
      ],
    );
  }

  function matrixWarmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 8);
    const b = randInt(rng, 0, 5);
    const c = randInt(rng, 0, 5);
    const d = randInt(rng, 1, 8);
    const e = randInt(rng, 1, 8);
    const f = randInt(rng, 0, 5);
    const g = randInt(rng, 0, 5);
    const h = randInt(rng, 1, 8);
    const sum = a + e;
    const product = a * e;
    const slip = product === sum ? sum + 1 : product;
    return attachMentor(
      "matrix-add-11",
      {
        prompt: `Find the $(1,1)$ entry of $${pmatrix(a, b, c, d)}+${pmatrix(e, f, g, h)}$.`,
        answer: String(sum),
        acceptableAnswers: [String(sum)],
        choices: makeChoices(rng, String(sum), [String(slip), String(b + f), String(sum + 1), String(a)]),
        hint: "Matrix addition adds entries that sit in the same position.",
        steps: [
          `The $(1,1)$ entries are $${a}$ and $${e}$.`,
          `$${a} + ${e} = ${sum}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}+${e}`),
        {
          id: "matrix-multiplied-instead",
          answer: String(slip),
          diagnosis:
            product === sum
              ? "That is one more than the sum of the matching top-left entries. Add only the two entries in that position."
              : "Addition does not multiply entries. Add the matching top-left entries from the two matrices instead.",
        },
      ],
    );
  }

  function matrixMastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 4);
    const b = randInt(rng, 1, 4);
    const c = randInt(rng, 1, 4);
    const d = randInt(rng, 1, 4);
    const e = randInt(rng, 1, 4);
    const f = randInt(rng, 1, 4);
    const g = randInt(rng, 1, 4);
    const h = randInt(rng, 1, 4);
    const top = a * e + b * g;
    const bottom = c * f + d * h;
    const trace = top + bottom;
    return attachMentor(
      "matrix-product-trace",
      {
        prompt: `Find the trace of $${pmatrix(a, b, c, d)}${pmatrix(e, f, g, h)}$.`,
        answer: String(trace),
        acceptableAnswers: [String(trace)],
        choices: makeChoices(rng, String(trace), [String(top), String(bottom), String(a + d + e + h), String(trace + 1)]),
        hint: "The trace of a product is the sum of the two diagonal entries. Each of those is a row-column dot product.",
        steps: [
          `The $(1,1)$ entry is $${a} \\cdot ${e} + ${b} \\cdot ${g} = ${top}$.`,
          `The $(2,2)$ entry is $${c} \\cdot ${f} + ${d} \\cdot ${h} = ${bottom}$.`,
          `The trace is $${top} + ${bottom} = ${trace}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${a}*${e}+${b}*${g})+(${c}*${f}+${d}*${h})`),
        {
          id: "matrix-trace-one-diagonal",
          answer: String(top),
          diagnosis:
            "That is only the top-left diagonal entry of the product. The trace also adds the bottom-right diagonal entry.",
        },
        {
          id: "matrix-trace-off-by-one",
          answer: String(trace + 1),
          diagnosis:
            "An extra unit was added onto the sum of the diagonal entries. The trace is just the top-left plus bottom-right diagonal entries.",
        },
      ],
    );
  }

  function determinantWarmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 9);
    const d = randInt(rng, 2, 9);
    const det = a * d;
    const added = a + d === det ? det + 1 : a + d;
    return attachMentor(
      "determinant-diagonal",
      {
        prompt: `Find the determinant of $${pmatrix(a, 0, 0, d)}$.`,
        answer: String(det),
        acceptableAnswers: [String(det)],
        choices: makeChoices(rng, String(det), [String(added), String(a), String(d), String(det + 1)]),
        hint: "For a diagonal matrix the off-diagonal products are $0$, so the determinant is the product of the diagonal entries.",
        steps: [
          `$ad - bc = ${a} \\cdot ${d} - 0 \\cdot 0$.`,
          `The determinant is $${det}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*${d}`),
        {
          id: "determinant-added-diagonal",
          answer: String(added),
          diagnosis:
            a + d === det
              ? "An extra unit was added to the product of the diagonal entries. For a diagonal matrix, multiply the two diagonal entries and stop there."
              : "The diagonal entries are multiplied, not added. For a diagonal matrix, the determinant equals the product of the two diagonal entries.",
        },
      ],
    );
  }

  function determinantMastery(rng: Rng): ProblemDraft {
    let a = randInt(rng, 1, 5);
    const b = randInt(rng, 0, 3);
    const c = randInt(rng, 0, 3);
    let d = randInt(rng, 1, 5);
    let det = a * d - b * c;
    if (Math.abs(det) < 2) {
      d += 2;
      det = a * d - b * c;
    }
    if (Math.abs(det) < 2) {
      a += 2;
      det = a * d - b * c;
    }
    const squared = det * det;
    return attachMentor(
      "determinant-squared",
      {
        prompt: `Let $A = ${pmatrix(a, b, c, d)}$. Find $\\det(A^{2})$.`,
        answer: String(squared),
        acceptableAnswers: [String(squared)],
        choices: makeChoices(rng, String(squared), [String(det), String(a * d), String(squared + 1), String(a + d)]),
        hint: "The determinant of a product multiplies. $\\det(A^2) = \\det(A) \\cdot \\det(A)$.",
        steps: [
          `$\\det(A) = ${a} \\cdot ${d} - ${b} \\cdot ${c} = ${det}$.`,
          `$\\det(A^{2}) = ${det}^2 = ${squared}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${a}*${d}-${b}*${c})^2`),
        {
          id: "determinant-forgot-square",
          answer: String(det),
          diagnosis:
            "The determinant of a squared matrix equals the square of $\\det(A)$. Compute $\\det(A)$ first, then multiply that value by itself.",
        },
        {
          id: "determinant-off-by-one",
          answer: String(squared + 1),
          diagnosis:
            "An extra unit was added onto the squared determinant. Find $\\det(A)$ first and multiply that value by itself without shifting the result.",
        },
      ],
    );
  }

  function eigenWarmup(rng: Rng): ProblemDraft {
    const scale = randInt(rng, 2, 8);
    const answer = String(scale);
    return attachMentor(
      "scalar-eigenvalue",
      {
        prompt: `What is an eigenvalue of $${pmatrix(scale, 0, 0, scale)}$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(scale * 2), String(scale * scale), "0", String(scale + 1)]),
        hint: "A scalar matrix $kI$ stretches every nonzero vector by $k$. That stretch is the eigenvalue.",
        steps: [
          `Both diagonal entries are $${scale}$, and the off-diagonal entries are $0$.`,
          `Every nonzero vector is scaled by $${scale}$, so an eigenvalue is $${scale}$.`,
        ],
        diagram: {
          kind: "vector",
          u: scale,
          v: 0,
          u2: 0,
          v2: scale,
          label: "u",
          label2: "v",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${scale}*1`),
        {
          id: "eigenvalue-reported-trace",
          answer: String(scale * 2),
          diagnosis:
            "That is the trace, the sum of the two diagonal entries. A scalar matrix stretches every nonzero vector by a single diagonal entry, not their sum.",
        },
        {
          id: "eigenvalue-off-diagonal",
          answer: "0",
          diagnosis:
            "The off-diagonal entry is zero, not the stretch factor. The eigenvalue of a scalar matrix is the shared diagonal entry.",
        },
      ],
    );
  }

  function eigenMastery(rng: Rng): ProblemDraft {
    const left = randInt(rng, 2, 6);
    let right = randInt(rng, 2, 6);
    if (left * right === left + right) right += 1;
    const off = randInt(rng, 1, 5);
    const product = left * right;
    const answer = String(product);
    const offSlip = off === product || off === left + right ? product + 1 : off;
    return attachMentor(
      "eigenvalue-product",
      {
        prompt: `What is the product of the eigenvalues of $${pmatrix(left, off, 0, right)}$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(left + right), String(offSlip), String(left), String(product + off)]),
        hint: "The eigenvalues of a triangular matrix are the diagonal entries. Their product is the determinant.",
        steps: [
          `The matrix is upper triangular, so the eigenvalues are $${left}$ and $${right}$.`,
          `Their product is $${left} \\cdot ${right} = ${product}$.`,
        ],
        diagram: {
          kind: "vector",
          u: left,
          v: 0,
          u2: 0,
          v2: right,
          label: "u",
          label2: "v",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${left}*${right}`),
        {
          id: "eigenvalue-added",
          answer: String(left + right),
          diagnosis:
            "The sum of the diagonal entries gives the trace, not the product. Multiply the two diagonal eigenvalues together instead.",
        },
        {
          id: "eigenvalue-off-diagonal",
          answer: String(offSlip),
          diagnosis:
            offSlip === off
              ? "The off-diagonal entry is not an eigenvalue of a triangular matrix. Multiply the two diagonal entries to find the product of the eigenvalues."
              : "An extra unit was added onto the product of the eigenvalues. Multiply the two diagonal entries of the triangular matrix and stop there.",
        },
      ],
    );
  }

  return {
    "rational-radical-expressions": { warmup: radicalWarmup, mastery: rationalMastery },
    "complex-numbers": { warmup: complexWarmup, mastery: complexMastery },
    "sequences-series": { warmup: sequenceWarmup, mastery: sequenceMastery },
    "unit-circle-radians": { warmup: radianWarmup, mastery: radianMastery },
    "function-composition-inverses": { warmup: compositionWarmup, mastery: compositionMastery },
    "vectors-polar-intro": { warmup: vectorWarmup, mastery: vectorMastery },
    "matrix-operations": { warmup: matrixWarmup, mastery: matrixMastery },
    "determinants-inverses": { warmup: determinantWarmup, mastery: determinantMastery },
    "eigenvalues-transformations": { warmup: eigenWarmup, mastery: eigenMastery },
  };
}
