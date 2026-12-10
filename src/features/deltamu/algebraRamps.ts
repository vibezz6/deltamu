import { coordinateFigure } from "./depthGenerators";
import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface AlgebraTools {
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

export interface AlgebraRamp {
  warmup: (rng: Rng) => ProblemDraft;
  mastery: (rng: Rng) => ProblemDraft;
}

function pair(x: number, y: number): string {
  return `(${x}, ${y})`;
}

export function uncombinedExponentSlip(expression: string): MistakePattern {
  return {
    id: "exponent-left-uncombined",
    answer: expression,
    diagnosis: "That value matches, but the exponent is still an expression. Write one integer.",
  };
}

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.",
  };
}

export function createAlgebraRamps(tools: AlgebraTools): Record<string, AlgebraRamp> {
  const { randInt, pick, makeChoices, attachMentor, formatLinear } = tools;

  function exponentsWarmup(rng: Rng): ProblemDraft {
    const root = randInt(rng, 3, 12);
    const sq = root * root;
    const ans = String(root);
    return attachMentor(
      "square-root-perfect",
      {
        prompt: `Evaluate $\\sqrt{${sq}}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(sq), String(root + 1), String(root * root * root)]),
        hint: `Find the whole number whose square is $${sq}$.`,
        steps: [
          `$${root}^2 = ${sq}$.`,
          `$\\sqrt{${sq}} = ${root}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`sqrt(${sq})`),
        {
          id: "reported-radicand",
          answer: String(sq),
          diagnosis: `The number inside the square root was left as the answer. $\\sqrt{${sq}}$ is the number that squares to $${sq}$, which is $${root}$.`,
        },
      ],
    );
  }

  function exponentsMastery(rng: Rng): ProblemDraft {
    const base = randInt(rng, 2, 4);
    const root = randInt(rng, 3, 9);
    const cube = base ** 3;
    const sq = root * root;
    const total = cube + root;
    const ans = String(total);
    return attachMentor(
      "cube-plus-square-root",
      {
        prompt: `Evaluate $${base}^3 + \\sqrt{${sq}}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(cube + sq), String(base * base + root), String(cube * root)]),
        hint: `Cube $${base}$ first, then add the square root of $${sq}$.`,
        steps: [
          `$${base}^3 = ${cube}$ and $\\sqrt{${sq}} = ${root}$.`,
          `$${cube} + ${root} = ${total}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${base}^3+sqrt(${sq})`),
        {
          id: "added-the-radicand",
          answer: String(cube + sq),
          diagnosis: `The number inside the square root was added. $\\sqrt{${sq}}$ is $${root}$, so the sum is $${cube} + ${root} = ${total}$.`,
        },
        {
          id: "squared-instead-of-cubed",
          answer: String(base * base + root),
          diagnosis: `$${base}$ was squared instead of cubed. $${base}^3 = ${cube}$, and $${cube} + ${root} = ${total}$.`,
        },
      ],
    );
  }

  function scientificWarmup(rng: Rng): ProblemDraft {
    const coeff = randInt(rng, 2, 9);
    const exp = randInt(rng, 1, 2);
    const val = coeff * 10 ** exp;
    const ans = String(val);
    return attachMentor(
      "sci-notation-whole-power",
      {
        prompt: `Write $${coeff} \\times 10^{${exp}}$ as a whole number.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(val * 10), String(Math.max(1, val / 10)), String(coeff * exp)]),
        hint: `Move the decimal point $${exp}$ place${exp === 1 ? "" : "s"} to the right.`,
        steps: [
          `$${coeff} \\times 10^{${exp}}$ shifts $${coeff}$ exactly $${exp}$ place${exp === 1 ? "" : "s"}.`,
          `The whole number is $${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${coeff}*10^${exp}`),
        {
          id: "shifted-one-extra-place",
          answer: String(val * 10),
          diagnosis:
            "The decimal moved one place too far. Count the exponent on ten carefully so you shift only that many places to the right.",
        },
      ],
    );
  }

  function scientificMastery(rng: Rng): ProblemDraft {
    let tenths = randInt(rng, 11, 99);
    if (tenths % 10 === 0) tenths += 1;
    const exp = randInt(rng, 4, 5);
    const mantissa = `${Math.floor(tenths / 10)}.${tenths % 10}`;
    const val = tenths * 10 ** (exp - 1);
    const ans = String(val);
    const withCommas = val.toLocaleString("en-US");
    return attachMentor(
      "sci-notation-decimal-power",
      {
        prompt: `Write $${mantissa} \\times 10^{${exp}}$ as a whole number.`,
        answer: ans,
        acceptableAnswers: [ans, withCommas],
        choices: makeChoices(rng, ans, [String(val * 10), String(val / 10), String(tenths * exp)]),
        hint: `The decimal in $${mantissa}$ moves $${exp}$ places to the right.`,
        steps: [
          `Start at $${mantissa}$ and shift the decimal $${exp}$ places right.`,
          `$${mantissa} \\times 10^{${exp}} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${mantissa}*10^${exp}`),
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
  }

  function expressionWarmup(rng: Rng): ProblemDraft {
    const x = randInt(rng, 2, 9);
    let added = randInt(rng, 2, 9);
    if ((x - 1) * (added - 1) === 1) added = 4;
    const val = x + added;
    const ans = String(val);
    return attachMentor(
      "eval-sum",
      {
        prompt: `Evaluate $x + ${added}$ when $x = ${x}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(x * added), String(x - added), String(x)]),
        hint: `Replace $x$ with $${x}$, then add $${added}$.`,
        steps: [
          `Substitute $x = ${x}$: $${x} + ${added}$.`,
          `$${x} + ${added} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${x}+${added}`),
        {
          id: "multiplied-instead-of-added",
          answer: String(x * added),
          diagnosis:
            "The variable and constant were multiplied instead of added. Substitute the given value for $x$, then add the two numbers.",
        },
      ],
    );
  }

  function expressionMastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 5);
    const x = randInt(rng, 2, 6);
    const square = a * x * x;
    const b = randInt(rng, 1, square - 1);
    const val = square - b;
    const ans = String(val);
    const noSquare = a * x - b;
    const squaredProduct = (a * x) ** 2 - b;
    return attachMentor(
      "eval-square-term",
      {
        prompt: `Evaluate $${a}x^2 - ${b}$ when $x = ${x}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(noSquare), String(square), String(squaredProduct)]),
        hint: `Square $${x}$ before multiplying by $${a}$, then subtract $${b}$.`,
        steps: [
          `$${x}^2 = ${x * x}$, so $${a}x^2 = ${a} \\times ${x * x} = ${square}$.`,
          `$${square} - ${b} = ${val}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*${x}^2-${b}`),
        {
          id: "skipped-the-square",
          answer: String(noSquare),
          diagnosis:
            "The variable was multiplied by the coefficient before squaring. Evaluate $x^2$ first, multiply by the coefficient, then subtract the constant.",
        },
        {
          id: "forgot-to-subtract",
          answer: String(square),
          diagnosis:
            "Evaluating the squared term is only the first step. Subtract the constant from that product to finish the expression.",
        },
      ],
    );
  }

  function likeTermsWarmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    let b = randInt(rng, 2, 6);
    if (a * b === a + b) b = 3;
    const ans = formatLinear(a + b, 0);
    return attachMentor(
      "combine-like-terms",
      {
        prompt: `Simplify $${a}x + ${b}x$.`,
        answer: ans,
        acceptableAnswers: [ans, ans.replace(/\s+/g, "")],
        choices: makeChoices(rng, ans, [formatLinear(a * b, 0), formatLinear(a, 0), formatLinear(a + b + 1, 0)]),
        hint: "Add the coefficients of the matching $x$ terms.",
        steps: [
          `$${a}x$ and $${b}x$ are like terms.`,
          `$${a}x + ${b}x = ${ans}$.`,
        ],
      },
      [
        {
          id: "multiplied-coefficients",
          answer: formatLinear(a * b, 0),
          diagnosis: `The coefficients were multiplied. Like terms add: $${a} + ${b} = ${a + b}$, so the sum is $${ans}$.`,
        },
      ],
    );
  }

  function likeTermsMastery(rng: Rng): ProblemDraft {
    const k = randInt(rng, 3, 5);
    const b = randInt(rng, 1, 6);
    const c = randInt(rng, 1, 6);
    const coeff = k - 1;
    const constant = k * b + c;
    const ans = formatLinear(coeff, constant);
    const forgotSign = formatLinear(coeff, k * b - c);
    const keptSecond = formatLinear(k, constant);
    return attachMentor(
      "distribute-then-subtract",
      {
        prompt: `Simplify $${k}(x + ${b}) - (x - ${c})$.`,
        answer: ans,
        acceptableAnswers: [ans, ans.replace(/\s+/g, "")],
        choices: makeChoices(rng, ans, [forgotSign, keptSecond, formatLinear(coeff, constant + k)]),
        hint: `Distribute $${k}$, then distribute the minus across $(x - ${c})$.`,
        steps: [
          `Distribute: $${k}x + ${k * b} - x + ${c}$.`,
          `Combine like terms: $${ans}$.`,
        ],
      },
      [
        {
          id: "forgot-minus-distribution",
          answer: forgotSign,
          diagnosis: `The minus in front of $(x - ${c})$ has to change both signs inside. $-(x - ${c})$ becomes $-x + ${c}$, so the constant is $${constant}$, not $${k * b - c}$.`,
        },
        {
          id: "left-the-second-x",
          answer: keptSecond,
          diagnosis: `The second $x$ was not subtracted. $${k}x - x = ${coeff}x$, so the simplified expression is $${ans}$.`,
        },
      ],
    );
  }

  function integerWarmup(rng: Rng): ProblemDraft {
    const p = randInt(rng, 2, 6);
    let q = randInt(rng, 2, 6);
    if (p * q === p + q) q = 3;
    const net = p + q;
    const ans = String(net);
    return attachMentor(
      "product-of-powers",
      {
        prompt: `Simplify $x^{${p}} \\cdot x^{${q}}$. What is the exponent of $x$?`,
        answer: ans,
        acceptableAnswers: [ans, `n = ${ans}`, `x^${ans}`],
        choices: makeChoices(rng, ans, [String(p * q), String(net + 1), String(p)]),
        hint: "Multiplying powers of the same base adds the exponents.",
        steps: [
          `$x^{${p}} \\cdot x^{${q}} = x^{${p}+${q}}$.`,
          `The exponent is $${net}$.`,
        ],
        formatConstraint: "evaluated-exponent",
      },
      [
        uncombinedExponentSlip(`${p}+${q}`),
        {
          id: "multiplied-exponents",
          answer: String(p * q),
          diagnosis: `The exponents were multiplied. A product of powers adds exponents: $${p} + ${q} = ${net}$.`,
        },
      ],
    );
  }

  function integerMastery(rng: Rng): ProblemDraft {
    const rows = [
      [2, 3, 1],
      [2, 3, 2],
      [2, 4, 1],
      [2, 4, 3],
      [2, 5, 1],
      [2, 5, 4],
      [3, 2, 1],
      [3, 3, 1],
      [3, 3, 4],
      [3, 4, 2],
      [4, 2, 1],
      [4, 3, 2],
    ] as const;
    const row = pick(rng, rows);
    const p = row[0];
    const q = row[1];
    const r = row[2];
    const product = p * q;
    const net = product - r;
    const ans = String(net);
    return attachMentor(
      "power-of-a-power",
      {
        prompt: `Simplify $(x^{${p}})^{${q}} \\div x^{${r}}$. What is the exponent of $x$?`,
        answer: ans,
        acceptableAnswers: [ans, `n = ${ans}`, `x^${ans}`],
        choices: makeChoices(rng, ans, [String(product), String(product + r), String(p + q - r)]),
        hint: "A power of a power multiplies exponents. Dividing then subtracts the denominator exponent.",
        steps: [
          `$(x^{${p}})^{${q}} = x^{${p} \\cdot ${q}} = x^{${product}}$.`,
          `Divide by $x^{${r}}$: $x^{${product}-${r}} = x^{${net}}$.`,
        ],
        formatConstraint: "evaluated-exponent",
      },
      [
        uncombinedExponentSlip(`${p}*${q}-${r}`),
        {
          id: "forgot-to-divide",
          answer: String(product),
          diagnosis: `The power rule was applied and the division was skipped. Subtract the denominator exponent: $${product} - ${r} = ${net}$.`,
        },
        {
          id: "added-exponents",
          answer: String(p + q - r),
          diagnosis: `The exponents $${p}$ and $${q}$ were added. A power of a power multiplies them: $${p} \\cdot ${q} - ${r} = ${net}$.`,
        },
      ],
    );
  }

  function oneStepWarmup(rng: Rng): ProblemDraft {
    const b = randInt(rng, 2, 9);
    const rhs = randInt(rng, 2, 12);
    const x = rhs + b;
    const ans = String(x);
    return attachMentor(
      "one-step-subtract",
      {
        prompt: `Solve for $x$: $x - ${b} = ${rhs}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(rhs - b), String(rhs), String(b)]),
        hint: `Add $${b}$ to both sides.`,
        steps: [
          `$x = ${rhs} + ${b}$.`,
          `$x = ${x}$. Check: $${x} - ${b} = ${rhs}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "expression-left-unevaluated",
          answer: `${rhs}+${b}`,
          diagnosis:
            "That sum equals the solution, but the arithmetic is not finished yet. Combine the terms into a single plain integer.",
        },
        {
          id: "subtracted-again",
          answer: String(rhs - b),
          diagnosis:
            "The constant was subtracted from the right side again. Since the equation already subtracts that constant from $x$, undo it by adding it to the right side instead.",
        },
      ],
    );
  }

  function oneStepMastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 9);
    let b = randInt(rng, 2, 9);
    if ((a - 1) * (b - 1) === 1) b = 3;
    const x = a * b;
    const ans = String(x);
    return attachMentor(
      "one-step-divide",
      {
        prompt: `Solve for $x$: $\\frac{x}{${a}} = ${b}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(b), String(a + b), String(x + a)]),
        hint: `Multiply both sides by $${a}$.`,
        steps: [
          `$x = ${b} \\times ${a}$.`,
          `$x = ${x}$. Check: $${x} \\div ${a} = ${b}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "expression-left-unevaluated",
          answer: `${b}*${a}`,
          diagnosis:
            "That product equals the solution, but the multiplication is not finished yet. Compute it into a single plain integer.",
        },
        {
          id: "copied-the-right-side",
          answer: String(b),
          diagnosis:
            "That copies the right side without clearing the divisor. Since $x$ is divided by a denominator, multiply both sides by that denominator to isolate $x$.",
        },
        {
          id: "added-instead-of-multiplied",
          answer: String(a + b),
          diagnosis:
            "The denominator was added to the right side instead of multiplied. To undo division on $x$, multiply both sides by that denominator.",
        },
      ],
    );
  }

  function slopeWarmup(rng: Rng): ProblemDraft {
    const m = randInt(rng, 1, 4);
    let b = randInt(rng, 1, 6);
    if (b === m) b = m + 1;
    const y1 = b + m;
    const ans = String(m);
    return attachMentor(
      "slope-unit-run",
      {
        prompt: `The graphed line passes through $(0, ${b})$ and $(1, ${y1})$. What is its slope?`,
        answer: ans,
        acceptableAnswers: [ans, `m = ${ans}`],
        choices: makeChoices(rng, ans, [String(b), String(-m), String(y1)]),
        hint: "Slope is the change in $y$ divided by the change in $x$. Here the run is $1$.",
        steps: [
          `Rise $= ${y1} - ${b} = ${m}$. Run $= 1 - 0 = 1$.`,
          `Slope $= \\frac{${m}}{1} = ${m}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: coordinateFigure(
          [
            { x: 0, y: b, label: `(0, ${b})` },
            { x: 1, y: y1, label: `(1, ${y1})` },
          ],
          [{ x1: 0, y1: b, x2: 1, y2: y1 }],
        ),
      },
      [
        unevaluatedIntegerSlip(`${y1}-${b}`),
        {
          id: "reported-intercept",
          answer: String(b),
          diagnosis:
            "That is the $y$-intercept where the line meets the vertical axis. Over a single unit step to the right, slope equals the vertical change from that intercept.",
        },
        {
          id: "slope-sign-flip",
          answer: String(-m),
          diagnosis:
            "The line rises as it moves from left to right, so its slope must be positive rather than negative.",
        },
      ],
    );
  }

  function slopeMastery(rng: Rng): ProblemDraft {
    const m = randInt(rng, 2, 4);
    const b = randInt(rng, 2, 8);
    const y2 = b - 2 * m;
    const ans = formatLinear(-m, b);
    const positive = formatLinear(m, b);
    const swapped = formatLinear(b, -m);
    const flipped = formatLinear(-m, -b);
    return attachMentor(
      "slope-intercept-negative",
      {
        prompt: `The graphed line passes through $(0, ${b})$ and $(2, ${y2})$. Write its slope-intercept expression, $mx + b$.`,
        answer: ans,
        acceptableAnswers: [ans, `y = ${ans}`],
        choices: makeChoices(rng, ans, [positive, swapped, flipped]),
        hint: "The y-intercept is the height at $x = 0$. A line that falls has a negative slope.",
        steps: [
          `The line crosses the y-axis at $(0, ${b})$, so the constant is $${b}$.`,
          `From $x = 0$ to $x = 2$, the change in $y$ is $${y2 - b}$ and the run is $2$, so $m = ${-m}$.`,
          `The expression is $${ans}$.`,
        ],
        diagram: coordinateFigure(
          [
            { x: 0, y: b, label: `(0, ${b})` },
            { x: 2, y: y2, label: `(2, ${y2})` },
          ],
          [{ x1: 0, y1: b, x2: 2, y2: y2 }],
        ),
      },
      [
        {
          id: "slope-sign-flip",
          answer: positive,
          diagnosis: `The slope was given a plus sign. The line falls from $(0, ${b})$ to $(2, ${y2})$, so $m = ${-m}$ and the expression is $${ans}$.`,
        },
        {
          id: "swapped-slope-intercept",
          answer: swapped,
          diagnosis: `The slope and the y-intercept traded places. The constant is the height at $x = 0$, which is $${b}$. The slope is $${-m}$.`,
        },
      ],
    );
  }

  function systemsWarmup(rng: Rng): ProblemDraft {
    const x = randInt(rng, 2, 9);
    let y = randInt(rng, 1, 8);
    if (y === x) y = x === 8 ? 1 : x + 1;
    const sum = x + y;
    const ans = String(x);
    return attachMentor(
      "system-given-y",
      {
        prompt: `Solve the system: $y = ${y}$ and $x + y = ${sum}$. What is $x$?`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(y), String(sum), String(sum + 1)]),
        hint: `Substitute the known value of $y$ into $x + y = ${sum}$.`,
        steps: [
          `Replace $y$ with $${y}$: $x + ${y} = ${sum}$.`,
          `$x = ${sum} - ${y} = ${x}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: coordinateFigure(
          [{ x, y }],
          [
            { x1: 0, y1: y, x2: x + 2, y2: y, tone: "accent" },
            { x1: 0, y1: sum, x2: x + 2, y2: y - 2, tone: "ink" },
          ],
        ),
      },
      [
        unevaluatedIntegerSlip(`${sum}-${y}`),
        {
          id: "solved-for-the-other-variable",
          answer: String(y),
          diagnosis:
            "That is the given value of $y$, not $x$. Substitute the known value of $y$ into the sum equation and subtract to isolate $x$.",
        },
        {
          id: "reported-the-sum",
          answer: String(sum),
          diagnosis:
            "That is the combined total $x + y$, not $x$ alone. Subtract the known value of $y$ from that total to find $x$.",
        },
      ],
    );
  }

  function systemsMastery(rng: Rng): ProblemDraft {
    const x = randInt(rng, 1, 6);
    let y = randInt(rng, 1, 6);
    if (y === x) y = x === 6 ? 1 : x + 1;
    const s1 = 2 * x + y;
    const s2 = x - y;
    const ans = pair(x, y);
    return attachMentor(
      "system-elimination-pair",
      {
        prompt: `Solve the system: $2x + y = ${s1}$ and $x - y = ${s2}$. What is the solution $(x, y)$?`,
        answer: ans,
        acceptableAnswers: [ans, `${x}, ${y}`],
        choices: makeChoices(rng, ans, [pair(y, x), pair(x, s1), pair(x, y + 1)]),
        hint: "Add the equations so $+y$ and $-y$ cancel, then substitute to find $y$.",
        steps: [
          `Add the equations: $3x = ${s1 + s2}$, so $x = ${x}$.`,
          `From $x - y = ${s2}$, $y = ${x} - (${s2}) = ${y}$.`,
          `The solution is $${ans}$.`,
        ],
        diagram: coordinateFigure(
          [{ x, y }],
          [
            { x1: x - 1, y1: y + 2, x2: x + 1, y2: y - 2, tone: "accent" },
            { x1: x - 1, y1: y - 1, x2: x + 1, y2: y + 1, tone: "ink" },
          ],
        ),
      },
      [
        {
          id: "swapped-coordinates",
          answer: pair(y, x),
          diagnosis: `The coordinates are reversed. Elimination gives $x = ${x}$ and then $y = ${y}$, so the point is $${ans}$.`,
        },
        {
          id: "used-a-right-hand-side",
          answer: pair(x, s1),
          diagnosis: `$${s1}$ is the right side of the first equation, not the $y$-coordinate. After finding $x = ${x}$, $y = ${y}$.`,
        },
      ],
    );
  }

  return {
    "exponents-roots": { warmup: exponentsWarmup, mastery: exponentsMastery },
    "scientific-notation": { warmup: scientificWarmup, mastery: scientificMastery },
    "algebra-expressions": { warmup: expressionWarmup, mastery: expressionMastery },
    "like-terms-distributive": { warmup: likeTermsWarmup, mastery: likeTermsMastery },
    "integer-exponents": { warmup: integerWarmup, mastery: integerMastery },
    "one-step-equations": { warmup: oneStepWarmup, mastery: oneStepMastery },
    "slope-intercept": { warmup: slopeWarmup, mastery: slopeMastery },
    "linear-systems": { warmup: systemsWarmup, mastery: systemsMastery },
  };
}
