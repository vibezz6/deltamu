import type { CoordinateSpec } from "@/features/stem/sampleLessons";
import type { DifficultyLevel } from "./difficulty";
import { createGeometryRamps } from "./geometryRamps";
import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface DepthTools {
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

export const DEPTH_TARGET_SECONDS: Record<string, number> = {
  "factoring-quadratics": 32,
  "graphing-lines": 30,
  "graphing-systems": 36,
  "distance-midpoint": 30,
  "parallel-transversals": 28,
  "similar-triangles": 30,
  "surface-area-volume": 32,
  "right-triangle-trig": 32,
};

export function coordinateFigure(
  points: { x: number; y: number; label?: string }[],
  segments: { x1: number; y1: number; x2: number; y2: number; tone?: "accent" | "ink" }[],
  label?: string,
): CoordinateSpec {
  const xs = [0, ...points.map((p) => p.x), ...segments.flatMap((s) => [s.x1, s.x2])];
  const ys = [0, ...points.map((p) => p.y), ...segments.flatMap((s) => [s.y1, s.y2])];
  return {
    kind: "coordinate",
    points,
    segments,
    window: {
      minX: Math.min(...xs) - 1,
      maxX: Math.max(...xs) + 1,
      minY: Math.min(...ys) - 1,
      maxY: Math.max(...ys) + 1,
    },
    ...(label ? { label } : {}),
  };
}

function factorToken(k: number): string {
  if (k > 0) return `(x+${k})`;
  if (k < 0) return `(x-${-k})`;
  return "(x)";
}

function factored(p: number, q: number): string {
  const [a, b] = p <= q ? [p, q] : [q, p];
  return `${factorToken(a)}${factorToken(b)}`;
}

function quadTex(b: number, c: number): string {
  let text = "x^2";
  if (b === 1) text += " + x";
  else if (b === -1) text += " - x";
  else if (b > 0) text += ` + ${b}x`;
  else if (b < 0) text += ` - ${Math.abs(b)}x`;
  if (c > 0) text += ` + ${c}`;
  else if (c < 0) text += ` - ${Math.abs(c)}`;
  return text;
}

function quadPlain(b: number, c: number): string {
  return quadTex(b, c).replace("x^2", "x²");
}

function otherFactorPair(p: number, q: number): [number, number] {
  const c = p * q;
  for (let i = 1; i <= Math.sqrt(c); i++) {
    if (c % i !== 0) continue;
    const j = c / i;
    if ((i === p && j === q) || (i === q && j === p)) continue;
    return [i, j];
  }
  return [1, c];
}

function texLinear(m: number, b: number): string {
  const slope = m === 1 ? "x" : m === -1 ? "-x" : `${m}x`;
  if (b === 0) return slope;
  return `${slope} ${b > 0 ? "+" : "-"} ${Math.abs(b)}`;
}

/** Right-hand side in mathEval ASCII: `x+2`, `2x-1`, `-x+4`. */
function asciiLinear(m: number, b: number): string {
  const slope = m === 1 ? "x" : m === -1 ? "-x" : `${m}x`;
  if (b === 0) return slope;
  return b > 0 ? `${slope}+${b}` : `${slope}-${-b}`;
}

function pair(x: number, y: number): string {
  return `(${x}, ${y})`;
}

function unevaluatedDecimalSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one decimal.",
  };
}

function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one plain integer.",
  };
}

export function createDepthGenerators(
  tools: DepthTools,
): Record<string, (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft> {
  const { randInt, pick, makeChoices, attachMentor, formatFrac, formatLinear } = tools;

  function attachFactored(
    patternId: string,
    draft: ProblemDraft,
    mistakes: MistakePattern[],
    unfactored: string,
  ): ProblemDraft {
    draft.formatConstraint = "factored-product";
    return attachMentor(
      patternId,
      draft,
      [
        {
          id: "left-unfactored",
          answer: unfactored,
          diagnosis: `That is still $${unfactored}$. Factor it into a product of factors.`,
        },
        ...mistakes,
      ],
    );
  }
  const geometryRamps = createGeometryRamps({
    randInt,
    pick,
    makeChoices,
    attachMentor,
    formatFrac,
    formatLinear,
  });

  function factoringWarmup(rng: Rng): ProblemDraft {
    const pairs: readonly [number, number][] = [
      [1, 2],
      [1, 3],
      [1, 4],
      [1, 5],
      [2, 3],
      [2, 5],
    ];
    const [p, q] = pick(rng, pairs);
    const b = p + q;
    const c = p * q;
    const answer = factored(p, q);
    const expr = quadTex(b, c);
    const flipped = factored(-p, -q);
    return attachFactored(
      "factor-monic-trinomial",
      {
        prompt: `Factor $${expr}$.`,
        answer,
        acceptableAnswers: [answer, factored(q, p)],
        choices: makeChoices(rng, answer, [flipped, factored(p, q + 1), factored(p + 1, q)]),
        hint: "Find two positive numbers that multiply to the constant and add to the middle coefficient.",
        steps: [
          `Look for two numbers with product $${c}$ and sum $${b}$.`,
          `Those numbers are $${p}$ and $${q}$.`,
          `So $${expr} = ${answer}$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "?",
          hLabel: "?",
          areaLabel: quadPlain(b, c),
        },
      },
      [
        {
          id: "factor-sign-flip",
          answer: flipped,
          diagnosis: `Both constants were given minus signs. In $${expr}$ the numbers $${p}$ and $${q}$ are positive: they multiply to $${c}$ and add to $${b}$.`,
        },
      ],
      expr,
    );
  }

  function factoringNonMonic(rng: Rng): ProblemDraft {
    const p = randInt(rng, 1, 5);
    let q = randInt(rng, 1, 6);
    if (q === p) q = q === 6 ? 1 : q + 1;
    const middle = 2 * q + p;
    const constant = p * q;
    const expr = `2x^2 + ${middle}x + ${constant}`;
    const answer = `(2x+${p})(x+${q})`;
    const flipped = `(2x-${p})(x-${q})`;
    const swapped = `(2x+${q})(x+${p})`;
    return attachFactored(
      "factor-non-monic",
      {
        prompt: `Factor $${expr}$.`,
        answer,
        acceptableAnswers: [answer, `(x+${q})(2x+${p})`],
        choices: makeChoices(rng, answer, [flipped, swapped, `(2x+${p})(x+${q + 1})`]),
        hint: "The leading $2$ has to split across the binomials so the cross terms add to the middle coefficient.",
        steps: [
          `$(2x + ${p})(x + ${q})$ puts $2$ on the first $x$.`,
          `The cross terms are $${2 * q}x + ${p}x = ${middle}x$.`,
          `The constant is $${p} \\cdot ${q} = ${constant}$, so $${expr} = ${answer}$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "?",
          hLabel: "?",
          areaLabel: `2x² + ${middle}x + ${constant}`,
        },
      },
      [
        {
          id: "factor-sign-flip",
          answer: flipped,
          diagnosis: `Both constants were made negative. $${expr}$ has a positive middle term and a positive constant, so both binomial constants stay positive.`,
        },
        {
          id: "factor-leading-split",
          answer: swapped,
          diagnosis: `The $2$ was paired with the wrong constant. $(2x + ${p})(x + ${q})$ is the split whose cross terms add to $${middle}x$.`,
        },
      ],
      expr,
    );
  }

  function factoringDifference(rng: Rng): ProblemDraft {
    const n = randInt(rng, 2, 9);
    const square = n * n;
    const expr = `x^2 - ${square}`;
    const answer = `(x-${n})(x+${n})`;
    const reversed = `(x+${n})(x-${n})`;
    const bothMinus = `(x-${n})(x-${n})`;
    const bothPlus = `(x+${n})(x+${n})`;
    return attachFactored(
      "factor-difference-of-squares",
      {
        prompt: `Factor $${expr}$.`,
        answer,
        acceptableAnswers: [answer, reversed],
        choices: makeChoices(rng, answer, [bothMinus, bothPlus, `(x-${n + 1})(x+${n + 1})`]),
        hint: "A difference of squares $x^2 - n^2$ factors as $(x - n)(x + n)$.",
        steps: [
          `$${square}$ is $${n}^2$.`,
          `$x^2 - ${n}^2 = (x - ${n})(x + ${n})$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "?",
          hLabel: "?",
          areaLabel: `x² - ${square}`,
        },
      },
      [
        {
          id: "factor-same-sign",
          answer: bothMinus,
          diagnosis: `Both factors were given minus signs. A difference of squares needs one minus and one plus: $(x - ${n})(x + ${n})$.`,
        },
        {
          id: "factor-squared-sum",
          answer: bothPlus,
          diagnosis: `$(x + ${n})^2$ expands to $x^2 + ${2 * n}x + ${square}$, which is not $${expr}$.`,
        },
      ],
      expr,
    );
  }

  function factoringGcf(rng: Rng): ProblemDraft {
    const rows = [
      [3, 2, 3],
      [2, 2, 3],
      [2, 3, 4],
      [4, 2, 3],
      [3, 3, 2],
      [5, 2, 3],
      [3, 2, 5],
      [2, 2, 5],
      [2, 4, 3],
      [4, 3, 2],
      [3, 4, 5],
      [2, 5, 3],
    ] as const;
    const row = pick(rng, rows);
    const g = row[0];
    const a = row[1];
    const b = row[2];
    const coeff = g * a;
    const constant = g * b;
    const answer = `${g}(${a}x+${b})`;
    const reversed = `(${a}x+${b})${g}`;
    const missedConstant = `${g}(${a}x+${constant})`;
    const wrongFactor = `${g + 1}(${a}x+${b})`;
    return attachFactored(
      "factor-gcf",
      {
        prompt: `Factor $${coeff}x + ${constant}$.`,
        answer,
        acceptableAnswers: [answer, reversed],
        choices: makeChoices(rng, answer, [missedConstant, wrongFactor, `${g}(${a}x+${b + 1})`]),
        hint: `Divide out the greatest common factor of $${coeff}$ and $${constant}$.`,
        steps: [
          `The greatest common factor of $${coeff}$ and $${constant}$ is $${g}$.`,
          `$${coeff}x + ${constant} = ${g}(${a}x + ${b})$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "?",
          hLabel: "?",
          areaLabel: `${coeff}x + ${constant}`,
        },
      },
      [
        {
          id: "gcf-missed-constant",
          answer: missedConstant,
          diagnosis: `The factor $${g}$ was divided out of the $x$ term only. $${constant} \\div ${g} = ${b}$, so the factoring is $${answer}$.`,
        },
        {
          id: "gcf-wrong-factor",
          answer: wrongFactor,
          diagnosis: `$${g + 1}$ is not the greatest common factor of $${coeff}$ and $${constant}$. The shared factor is $${g}$, which gives $${answer}$.`,
        },
      ],
      `${coeff}x + ${constant}`,
    );
  }

  function factoringMastery(rng: Rng): ProblemDraft {
    const mode = randInt(rng, 0, 2);
    if (mode === 0) return factoringNonMonic(rng);
    if (mode === 1) return factoringDifference(rng);
    return factoringGcf(rng);
  }

  function graphLineWarmup(rng: Rng): ProblemDraft {
    const m = randInt(rng, 1, 4);
    let b = randInt(rng, 1, 6);
    if (b === m) b = m === 6 ? 1 : m + 1;
    const y2 = b + 2 * m;
    const answer = formatLinear(m, b);
    return attachMentor(
      "graph-equation",
      {
        prompt: `The graphed line passes through $(0, ${b})$ and $(2, ${y2})$. Write its slope-intercept expression, $mx + b$.`,
        answer,
        acceptableAnswers: [answer, `y = ${answer}`],
        choices: makeChoices(rng, answer, [
          formatLinear(m, -b),
          formatLinear(m + 1, b),
          formatLinear(b, m),
        ]),
        hint: "The y-intercept is the height at $x = 0$. Slope is rise over run.",
        steps: [
          `The line crosses the y-axis at $(0, ${b})$, so $b = ${b}$.`,
          `From $x = 0$ to $x = 2$, the rise is $${y2 - b}$ and the run is $2$, so $m = ${m}$.`,
          `The expression is $${answer}$.`,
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
          id: "graph-intercept-sign",
          answer: formatLinear(m, -b),
          diagnosis: `The intercept was given the wrong sign. The graphed line crosses the y-axis at $(0, ${b})$, so the constant term is $${b}$, not $${-b}$.`,
        },
        {
          id: "graph-swapped-slope-intercept",
          answer: formatLinear(b, m),
          diagnosis: `The slope and the y-intercept traded places. The constant is the y-value at $x = 0$, which is $${b}$. The slope is rise $${y2 - b}$ over run $2$, which is $${m}$.`,
        },
      ],
    );
  }

  function graphLineMastery(rng: Rng): ProblemDraft {
    const slope = randInt(rng, 1, 3);
    const m = -slope;
    const b = randInt(rng, 10, 16);
    const y2 = b + 2 * m;
    const y3 = b + 3 * m;
    const answer = String(y3);
    return attachMentor(
      "graph-read-y",
      {
        prompt: `The graphed line passes through $(0, ${b})$ and $(2, ${y2})$. What is the y-coordinate when $x = 3$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [String(b), String(y2), String(b + m), String(y3 - 1)]),
        hint: "The line falls as $x$ increases. From the y-intercept, move three units right and change height by three times the slope.",
        steps: [
          `Slope $m = \\frac{${y2 - b}}{2} = ${m}$.`,
          `At $x = 3$, $y = ${b} + 3 \\cdot (${m}) = ${y3}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: coordinateFigure(
          [
            { x: 0, y: b, label: `(0, ${b})` },
            { x: 2, y: y2, label: `(2, ${y2})` },
          ],
          [{ x1: 0, y1: b, x2: 3, y2: y3 }],
        ),
      },
      [
        unevaluatedIntegerSlip(`${b}+3*(${m})`),
        {
          id: "graph-read-intercept",
          answer: String(b),
          diagnosis:
            "That is the $y$-intercept where the line crosses the vertical axis. Follow the slope three units to the right from that height to reach the requested coordinate.",
        },
        {
          id: "graph-read-far-point",
          answer: String(y2),
          diagnosis:
            "That is the height at the second plotted point. Step one unit farther to the right using the slope to find the target height.",
        },
      ],
    );
  }

  function systemPoint(rng: Rng): { x: number; y: number } {
    const x = randInt(rng, 1, 3);
    let y = randInt(rng, 1, 4);
    if (y === x) y = x + 1;
    return { x, y };
  }

  function graphSystemWarmup(rng: Rng): ProblemDraft {
    const { x, y } = systemPoint(rng);
    const b1 = y - x;
    const b2 = y - 2 * x;
    const answer = pair(x, y);
    const xL = x - 2;
    const xR = x + 2;
    return attachMentor(
      "graph-intersection",
      {
        prompt: `The lines $y = ${texLinear(1, b1)}$ and $y = ${texLinear(2, b2)}$ are graphed. What is their intersection point?`,
        answer,
        acceptableAnswers: [answer, `${x}, ${y}`],
        choices: makeChoices(rng, answer, [
          pair(y, x),
          pair(0, b2),
          pair(x + 1, y),
          pair(x, y + 1),
        ]),
        hint: "The solution is the point that sits on both lines. Set the right-hand sides equal.",
        steps: [
          `Set $${texLinear(1, b1)} = ${texLinear(2, b2)}$.`,
          `$x = ${b1 - b2}$, so $x = ${x}$.`,
          `Then $y = ${x} + (${b1}) = ${y}$. The point is $${answer}$.`,
        ],
        diagram: coordinateFigure(
          [{ x, y }],
          [
            { x1: xL, y1: xL + b1, x2: xR, y2: xR + b1, tone: "accent" },
            { x1: xL, y1: 2 * xL + b2, x2: xR, y2: 2 * xR + b2, tone: "ink" },
          ],
          "intersection",
        ),
        graphPreset: { f: asciiLinear(1, b1), g: asciiLinear(2, b2) },
      },
      [
        {
          id: "graph-swapped-coordinates",
          answer: pair(y, x),
          diagnosis: `The coordinates are reversed. On the plane, $x$ comes first. These lines meet at $${answer}$.`,
        },
        {
          id: "graph-axis-intercept",
          answer: pair(0, b2),
          diagnosis: `That point is where one line meets the y-axis. The solution is where the two lines meet each other, at $${answer}$.`,
        },
      ],
    );
  }

  function graphSystemMastery(rng: Rng): ProblemDraft {
    const { x, y } = systemPoint(rng);
    const b1 = y - 2 * x;
    const b2 = y + x;
    const answer = pair(x, y);
    const xL = x - 2;
    const xR = x + 2;
    return attachMentor(
      "graph-intersection",
      {
        prompt: `The lines $y = ${texLinear(2, b1)}$ and $y = ${texLinear(-1, b2)}$ are graphed. What is their intersection point?`,
        answer,
        acceptableAnswers: [answer, `${x}, ${y}`],
        choices: makeChoices(rng, answer, [
          pair(y, x),
          pair(0, b2),
          pair(x + 1, y),
          pair(x, y + 1),
        ]),
        hint: "The solution is the point that sits on both lines. Set the right-hand sides equal.",
        steps: [
          `Set $${texLinear(2, b1)} = ${texLinear(-1, b2)}$.`,
          `$3x = ${b2 - b1}$, so $x = ${x}$.`,
          `Then $y = 2 \\cdot ${x} + (${b1}) = ${y}$. The point is $${answer}$.`,
        ],
        diagram: coordinateFigure(
          [{ x, y }],
          [
            { x1: xL, y1: 2 * xL + b1, x2: xR, y2: 2 * xR + b1, tone: "accent" },
            { x1: xL, y1: -xL + b2, x2: xR, y2: -xR + b2, tone: "ink" },
          ],
          "intersection",
        ),
        graphPreset: { f: asciiLinear(2, b1), g: asciiLinear(-1, b2) },
      },
      [
        {
          id: "graph-swapped-coordinates",
          answer: pair(y, x),
          diagnosis: `The coordinates are reversed. On the plane, $x$ comes first. These lines meet at $${answer}$.`,
        },
        {
          id: "graph-axis-intercept",
          answer: pair(0, b2),
          diagnosis: `That point is where one line meets the y-axis. The solution is where the two lines meet each other, at $${answer}$.`,
        },
      ],
    );
  }

  return {
    "factoring-quadratics": (rng, difficulty) => {
      if (difficulty === 1) return factoringWarmup(rng);
      if (difficulty === 3) return factoringMastery(rng);
      const pairs: readonly [number, number][] = [
        [1, 6],
        [2, 3],
        [1, 8],
        [2, 4],
        [2, 6],
        [3, 4],
        [1, 12],
        [3, 5],
        [4, 5],
        [2, 9],
        [3, 6],
        [4, 6],
      ];
      const [p, q] = pick(rng, pairs);
      const mode = randInt(rng, 0, 2);
      const fp = mode === 1 ? -p : p;
      const fq = mode === 0 ? q : -q;
      const b = fp + fq;
      const c = fp * fq;
      const answer = factored(fp, fq);
      const [i, j] = otherFactorPair(p, q);
      const wrong =
        mode === 0 ? factored(i, j) : mode === 1 ? factored(-i, -j) : factored(i, -j);
      const flipped = factored(-fp, -fq);
      const oneSign = factored(fp, -fq);
      const expr = quadTex(b, c);
      return attachFactored(
        "factor-monic-trinomial",
        {
          prompt: `Factor $${expr}$.`,
          answer,
          acceptableAnswers: [answer, factored(fq, fp)],
          choices: makeChoices(rng, answer, [flipped, wrong, oneSign, factored(fp, fq + 1)]),
          hint: "Find two numbers that multiply to the constant and add to the middle coefficient.",
          steps: [
            `Look for two numbers with product $${c}$ and sum $${b}$.`,
            `Those numbers are $${fp}$ and $${fq}$.`,
            `So $${expr} = ${answer}$.`,
          ],
          diagram: {
            kind: "rectangle",
            w: 8,
            h: 5,
            wLabel: "?",
            hLabel: "?",
            areaLabel: quadPlain(b, c),
          },
        },
        [
          {
            id: "factor-sign-flip",
            answer: flipped,
            diagnosis: `The constants in the binomials have the wrong signs. In $${expr}$, the two numbers must multiply to $${c}$ and add to $${b}$. Flipping both signs changes that sum.`,
          },
          {
            id: "factor-pair-not-the-sum",
            answer: wrong,
            diagnosis: `That pair multiplies to the constant $${c}$, but the two numbers do not add to the middle coefficient $${b}$. Both the product and the sum have to match before the trinomial is factored.`,
          },
        ],
        expr,
      );
    },

    "graphing-lines": (rng, difficulty) => {
      if (difficulty === 1) return graphLineWarmup(rng);
      if (difficulty === 3) return graphLineMastery(rng);
      const m = randInt(rng, 2, 4);
      const bChoices = [1, 2, 3, 4].filter((n) => n !== m);
      const b = pick(rng, bChoices);
      const y2 = b + 2 * m;
      const diagram = coordinateFigure(
        [
          { x: 0, y: b, label: `(0, ${b})` },
          { x: 2, y: y2, label: `(2, ${y2})` },
        ],
        [{ x1: 0, y1: b, x2: 2, y2: y2 }],
      );
      if (rng() < 0.5) {
        const answer = formatLinear(m, b);
        return attachMentor(
          "graph-equation",
          {
            prompt: `The graphed line passes through $(0, ${b})$ and $(2, ${y2})$. Write its slope-intercept expression, $mx + b$.`,
            answer,
            acceptableAnswers: [answer, `y = ${answer}`],
            choices: makeChoices(rng, answer, [
              formatLinear(m, -b),
              formatLinear(m + 1, b),
              formatLinear(b, m),
            ]),
            hint: "The y-intercept is the height at $x = 0$. Slope is rise over run.",
            steps: [
              `The line crosses the y-axis at $(0, ${b})$, so $b = ${b}$.`,
              `From $x = 0$ to $x = 2$, the rise is $${y2 - b}$ and the run is $2$, so $m = ${m}$.`,
              `The expression is $${answer}$.`,
            ],
            diagram,
          },
          [
            {
              id: "graph-intercept-sign",
              answer: formatLinear(m, -b),
              diagnosis: `The intercept was given the wrong sign. The graphed line crosses the y-axis at $(0, ${b})$, so the constant term is $${b}$, not $${-b}$.`,
            },
            {
              id: "graph-swapped-slope-intercept",
              answer: formatLinear(b, m),
              diagnosis: `The slope and the y-intercept traded places. The constant is the y-value at $x = 0$, which is $${b}$. The slope is rise $${y2 - b}$ over run $2$, which is $${m}$.`,
            },
          ],
        );
      }
      const y1 = b + m;
      const answer = String(y1);
      return attachMentor(
        "graph-read-y",
        {
          prompt: `The graphed line passes through $(0, ${b})$ and $(2, ${y2})$. What is the y-coordinate when $x = 1$?`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, [String(b), String(y2), String(y1 + 3), String(y2 + 1)]),
          hint: "Move one unit right from the y-intercept. That rise equals the slope.",
          steps: [
            `Slope $m = \\frac{${y2 - b}}{2} = ${m}$.`,
            `At $x = 1$, $y = ${b} + ${m} = ${y1}$.`,
          ],
          formatConstraint: "evaluated-integer",
          diagram,
        },
        [
          unevaluatedIntegerSlip(`${b}+${m}`),
          {
            id: "graph-read-intercept",
            answer: String(b),
            diagnosis:
              "That is the $y$-intercept where the line crosses the vertical axis. Move one unit right by adding the slope to that starting height.",
          },
          {
            id: "graph-read-far-point",
            answer: String(y2),
            diagnosis:
              "That is the height at the second plotted point. The requested input sits halfway between the two plotted points, one unit right of the vertical axis.",
          },
        ],
      );
    },

    "graphing-systems": (rng, difficulty) => {
      if (difficulty === 1) return graphSystemWarmup(rng);
      if (difficulty === 3) return graphSystemMastery(rng);
      const x = randInt(rng, 1, 3);
      const y = randInt(rng, 0, 3);
      const b1 = y - x;
      const b2 = y + x;
      const answer = pair(x, y);
      const xL = x - 2;
      const xR = x + 2;
      return attachMentor(
        "graph-intersection",
        {
          prompt: `The lines $y = ${texLinear(1, b1)}$ and $y = ${texLinear(-1, b2)}$ are graphed. What is their intersection point?`,
          answer,
          acceptableAnswers: [answer, `${x}, ${y}`],
          choices: makeChoices(rng, answer, [
            pair(y, x),
            pair(0, b2),
            pair(x + 1, y),
            pair(x, y + 1),
            pair(0, b1),
          ]),
          hint: "The solution is the point that sits on both lines. Set the right-hand sides equal.",
          steps: [
            `Set $${texLinear(1, b1)} = ${texLinear(-1, b2)}$.`,
            `$2x = ${b2 - b1}$, so $x = ${x}$.`,
            `Then $y = ${x} + (${b1}) = ${y}$. The point is $${answer}$.`,
          ],
          diagram: coordinateFigure(
            [{ x, y }],
            [
              { x1: xL, y1: xL + b1, x2: xR, y2: xR + b1, tone: "accent" },
              { x1: xL, y1: -xL + b2, x2: xR, y2: -xR + b2, tone: "ink" },
            ],
            "intersection",
          ),
          graphPreset: { f: asciiLinear(1, b1), g: asciiLinear(-1, b2) },
        },
        [
          {
            id: "graph-swapped-coordinates",
            answer: pair(y, x),
            diagnosis: `The coordinates are reversed. On the plane, $x$ comes first. These lines meet at $${answer}$.`,
          },
          {
            id: "graph-axis-intercept",
            answer: pair(0, b2),
            diagnosis: `That point is where one line meets the y-axis. The solution is where the two lines meet each other, at $${answer}$.`,
          },
        ],
      );
    },

    "distance-midpoint": (rng, difficulty) => {
      if (difficulty === 1) return geometryRamps["distance-midpoint"].warmup(rng);
      if (difficulty === 3) return geometryRamps["distance-midpoint"].mastery(rng);
      if (rng() < 0.5) {
        const triples: readonly [number, number, number][] = [
          [6, 8, 10],
          [5, 12, 13],
          [8, 15, 17],
          [9, 12, 15],
          [7, 24, 25],
        ];
        const [dx, dy, dist] = pick(rng, triples);
        const x1 = randInt(rng, 0, 2);
        const y1 = randInt(rng, 0, 2);
        const x2 = x1 + dx;
        const y2 = y1 + dy;
        const answer = String(dist);
        return attachMentor(
          "coordinate-distance",
          {
            prompt: `What is the distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
            answer,
            acceptableAnswers: [answer],
            choices: makeChoices(rng, answer, [String(dx + dy), String(dx), String(dist * dist), String(dy)]),
            hint: "Distance is $\\sqrt{(\\Delta x)^2 + (\\Delta y)^2}$.",
            steps: [
              `Horizontal change $= ${dx}$. Vertical change $= ${dy}$.`,
              `$\\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${dx * dx + dy * dy}} = ${dist}$.`,
            ],
            diagram: coordinateFigure(
              [
                { x: x1, y: y1, label: `(${x1}, ${y1})` },
                { x: x2, y: y2, label: `(${x2}, ${y2})` },
              ],
              [{ x1, y1, x2, y2 }],
            ),
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`sqrt(${dx}*${dx}+${dy}*${dy})`),
            {
              id: "distance-added-legs",
              answer: String(dx + dy),
              diagnosis:
                "The horizontal and vertical changes were added. Distance follows the Pythagorean relation: square each change, add, then take the square root.",
            },
          ],
        );
      }
      const dx = pick(rng, [4, 6, 8, 10]);
      const dy = pick(rng, [2, 4, 6, 8]);
      const x1 = 0;
      const y1 = randInt(rng, 0, 3);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const answer = pair(mx, my);
      return attachMentor(
        "coordinate-midpoint",
        {
          prompt: `What is the midpoint of $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
          answer,
          acceptableAnswers: [answer, `${mx}, ${my}`],
          choices: makeChoices(rng, answer, [pair(x2, y2), pair(mx, y2), pair(x2, my), pair(x1, y1)]),
          hint: "Average the x-coordinates, then average the y-coordinates.",
          steps: [
            `Midpoint x $= (${x1} + ${x2}) / 2 = ${mx}$.`,
            `Midpoint y $= (${y1} + ${y2}) / 2 = ${my}$.`,
            `The midpoint is $${answer}$.`,
          ],
          diagram: coordinateFigure(
            [
              { x: x1, y: y1, label: `(${x1}, ${y1})` },
              { x: x2, y: y2, label: `(${x2}, ${y2})` },
            ],
            [{ x1, y1, x2, y2 }],
          ),
        },
        [
          {
            id: "midpoint-one-coordinate",
            answer: pair(mx, y2),
            diagnosis: `Only the x-coordinate was averaged. The midpoint averages both: $x = ${mx}$ and $y = ${my}$, so the point is $${answer}$.`,
          },
          {
            id: "midpoint-used-endpoint",
            answer: pair(x2, y2),
            diagnosis: `That is an endpoint. The midpoint sits halfway between the two points, at $${answer}$.`,
          },
        ],
      );
    },

    "parallel-transversals": (rng, difficulty) => {
      if (difficulty === 1) return geometryRamps["parallel-transversals"].warmup(rng);
      if (difficulty === 3) return geometryRamps["parallel-transversals"].mastery(rng);
      const deg = randInt(rng, 35, 72);
      const supp = 180 - deg;
      const relation = pick(rng, ["corresponding", "alternate", "consecutive"] as const);
      const ask =
        relation === "corresponding" ? "lower-sw" : relation === "alternate" ? "lower-ne" : "lower-nw";
      const answer = String(relation === "consecutive" ? supp : deg);
      const slip = String(relation === "consecutive" ? deg : supp);
      const name =
        relation === "corresponding"
          ? "corresponding angle"
          : relation === "alternate"
            ? "alternate interior angle"
            : "consecutive interior angle";
      return attachMentor(
        `transversal-${relation}`,
        {
          prompt: `Two parallel lines are cut by a transversal. The marked angle is $${deg}^\\circ$. What is the ${name}, in degrees?`,
          answer,
          acceptableAnswers: [answer, `${answer}°`],
          choices: makeChoices(rng, answer, [slip, String(90), String(deg + 10), String(360 - deg)]),
          hint:
            relation === "consecutive"
              ? "Consecutive interior angles add to $180^\\circ$."
              : "Corresponding angles and alternate interior angles are equal when the lines are parallel.",
          steps:
            relation === "consecutive"
              ? [
                  `Consecutive interior angles are supplementary.`,
                  `$180 - ${deg} = ${supp}$.`,
                ]
              : [
                  `With parallel lines, the ${name} equals the marked angle.`,
                  `The angle is $${deg}^\\circ$.`,
                ],
          diagram: {
            kind: "transversal",
            degrees: deg,
            given: "upper-sw",
            ask,
          },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(relation === "consecutive" ? `180-${deg}` : `${deg}+0`),
          {
            id: relation === "consecutive" ? "transversal-copied-angle" : "transversal-used-supplement",
            answer: slip,
            diagnosis:
              relation === "consecutive"
                ? "The marked angle was copied. Consecutive interior angles are supplementary, so they add to $180^\\circ$."
                : "The supplement was used. When the lines are parallel, this angle matches the marked angle. The supplement belongs to consecutive interior angles.",
          },
        ],
      );
    },

    "similar-triangles": (rng, difficulty) => {
      if (difficulty === 1) return geometryRamps["similar-triangles"].warmup(rng);
      if (difficulty === 3) return geometryRamps["similar-triangles"].mastery(rng);
      const scale = rng() < 0.5 ? 2 : 3;
      let base = randInt(rng, 3, 6);
      let height = randInt(rng, 4, 8);
      if (base === height) height += 2;
      if (base === scale) base += 1;
      const largeB = base * scale;
      const largeH = height * scale;
      const answer = String(largeH);
      return attachMentor(
        "similar-missing-side",
        {
          prompt: `Two triangles are similar. The smaller has base $${base}$ and height $${height}$. The larger has base $${largeB}$. What is the larger height?`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, [
            String(height + scale),
            String(largeB),
            String(height * base),
            String(height),
            String(largeH + base),
          ]),
          hint: "The scale factor is larger base ÷ smaller base. Multiply the small height by that factor.",
          steps: [
            `Scale factor $= ${largeB} \\div ${base} = ${scale}$.`,
            `Larger height $= ${height} \\times ${scale} = ${largeH}$.`,
          ],
          diagram: {
            kind: "similar",
            leftBase: String(base),
            leftHeight: String(height),
            rightBase: String(largeB),
            rightHeight: "?",
          },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${height}*${scale}`),
          {
            id: "similar-added-scale",
            answer: String(height + scale),
            diagnosis:
              "The scale factor was added to the small height. Similar sides grow by multiplication, using the scale factor from the two bases.",
          },
          {
            id: "similar-copied-base",
            answer: String(largeB),
            diagnosis:
              "That is the larger base, which is already given. The missing measurement is the larger height, the small height times the scale factor.",
          },
        ],
      );
    },

    "surface-area-volume": (rng, difficulty) => {
      if (difficulty === 1) return geometryRamps["surface-area-volume"].warmup(rng);
      if (difficulty === 3) return geometryRamps["surface-area-volume"].mastery(rng);
      const roll = rng();
      if (roll < 0.4) {
        const prisms: readonly [number, number, number][] = [
          [2, 3, 4],
          [2, 4, 5],
          [3, 3, 4],
          [2, 3, 5],
          [3, 4, 5],
          [2, 2, 3],
          [2, 5, 6],
          [3, 3, 5],
        ];
        const [l, w, h] = pick(rng, prisms);
        const volume = l * w * h;
        const sa = 2 * (l * w + l * h + w * h);
        const answer = String(volume);
        return attachMentor(
          "prism-volume",
          {
            prompt: `A rectangular prism is $${l}$ by $${w}$ by $${h}$. What is its volume?`,
            answer,
            acceptableAnswers: [answer],
            choices: makeChoices(rng, answer, [String(sa), String(l * w), String(l + w + h), String(volume + l)]),
            hint: "Volume $= \\text{length} \\times \\text{width} \\times \\text{height}$.",
            steps: [
              `$V = ${l} \\times ${w} \\times ${h}$.`,
              `$V = ${volume}$.`,
            ],
            diagram: { kind: "prism", length: String(l), width: String(w), height: String(h) },
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`${l}*${w}*${h}`),
            {
              id: "volume-used-surface-area",
              answer: String(sa),
              diagnosis:
                "That total is the surface area of the six faces. Volume is the space inside the prism, the product of the three edge lengths.",
            },
          ],
        );
      }
      if (roll < 0.75) {
        const prisms: readonly [number, number, number][] = [
          [2, 3, 4],
          [2, 4, 5],
          [3, 3, 4],
          [2, 3, 5],
          [3, 4, 5],
          [2, 2, 3],
          [2, 5, 6],
          [3, 3, 5],
        ];
        const [l, w, h] = pick(rng, prisms);
        const volume = l * w * h;
        const sa = 2 * (l * w + l * h + w * h);
        const answer = String(sa);
        return attachMentor(
          "prism-surface-area",
          {
            prompt: `A rectangular prism is $${l}$ by $${w}$ by $${h}$. What is its surface area?`,
            answer,
            acceptableAnswers: [answer],
            choices: makeChoices(rng, answer, [String(volume), String(l * w), String(2 * l * w), String(l + w + h)]),
            hint: "Add the three different faces, then double, because each face has a match.",
            steps: [
              `Faces: $${l}\\times${w} = ${l * w}$, $${l}\\times${h} = ${l * h}$, $${w}\\times${h} = ${w * h}$.`,
              `Surface area $= 2(${l * w} + ${l * h} + ${w * h}) = ${sa}$.`,
            ],
            diagram: { kind: "prism", length: String(l), width: String(w), height: String(h) },
            formatConstraint: "evaluated-integer",
          },
          [
            unevaluatedIntegerSlip(`2*(${l * w}+${l * h}+${w * h})`),
            {
              id: "surface-used-volume",
              answer: String(volume),
              diagnosis:
                "That is the volume, the space inside the prism. Surface area adds every face, doubling each of the three different face areas.",
            },
            {
              id: "surface-one-face",
              answer: String(l * w),
              diagnosis: `That is the area of only one face. A rectangular prism has three pairs of faces, so each pair is doubled and the three pairs are added.`,
            },
          ],
        );
      }
      const r = pick(rng, [3, 4, 5]);
      const h = pick(rng, [2, 3, 4, 5, 6]);
      const vol = Number((3.14 * r * r * h).toFixed(2));
      const base = Number((3.14 * r * r).toFixed(2));
      const lateral = Number((2 * 3.14 * r * h).toFixed(2));
      const diam = Number((3.14 * (2 * r) * (2 * r) * h).toFixed(2));
      const answer = String(vol);
      return attachMentor(
        "cylinder-volume",
        {
          prompt: `A cylinder has radius $${r}$ and height $${h}$. What is its volume? Use $\\pi \\approx 3.14$.`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, [String(base), String(lateral), String(diam)]),
          hint: "Volume $= \\pi r^2 h$. Square the radius, then multiply by $3.14$ and by the height.",
          steps: [
            `$r^2 = ${r * r}$.`,
            `$V = 3.14 \\times ${r * r} \\times ${h} = ${vol}$.`,
          ],
          diagram: { kind: "cylinder", radius: String(r), height: String(h) },
          formatConstraint: "evaluated-decimal",
        },
        [
          unevaluatedDecimalSlip(`3.14*${r}*${r}*${h}`),
          {
            id: "cylinder-forgot-height",
            answer: String(base),
            diagnosis: `That is the area of the circular base. Volume multiplies the base area by the height $${h}$: $3.14 \\times ${r * r} \\times ${h} = ${vol}$.`,
          },
          {
            id: "cylinder-used-diameter",
            answer: String(diam),
            diagnosis: `The diameter was squared instead of the radius. Use $r = ${r}$, so $r^2 = ${r * r}$, then multiply by $3.14$ and by the height $${h}$.`,
          },
        ],
      );
    },

    "right-triangle-trig": (rng, difficulty) => {
      if (difficulty === 1) return geometryRamps["right-triangle-trig"].warmup(rng);
      if (difficulty === 3) return geometryRamps["right-triangle-trig"].mastery(rng);
      if (rng() < 0.62) {
        const triples: readonly [number, number, number][] = [
          [3, 4, 5],
          [5, 12, 13],
          [8, 15, 17],
          [7, 24, 25],
          [20, 21, 29],
        ];
        const [opp, adj, hyp] = pick(rng, triples);
        const which = pick(rng, ["sin", "cos", "tan"] as const);
        const command = which === "sin" ? "\\sin" : which === "cos" ? "\\cos" : "\\tan";
        const answer =
          which === "sin"
            ? formatFrac(opp, hyp)
            : which === "cos"
              ? formatFrac(adj, hyp)
              : formatFrac(opp, adj);
        const swapped =
          which === "sin"
            ? formatFrac(adj, hyp)
            : which === "cos"
              ? formatFrac(opp, hyp)
              : formatFrac(adj, opp);
        const other = which === "tan" ? formatFrac(opp, hyp) : formatFrac(opp, adj);
        const upside =
          which === "sin"
            ? formatFrac(hyp, opp)
            : which === "cos"
              ? formatFrac(hyp, adj)
              : formatFrac(hyp, opp);
        const ratioName = which === "sin" ? "opposite over hypotenuse" : which === "cos" ? "adjacent over hypotenuse" : "opposite over adjacent";
        return attachMentor(
          `trig-${which}`,
          {
            prompt: `In a right triangle, $\\angle A$ has opposite side $${opp}$, adjacent side $${adj}$, and hypotenuse $${hyp}$. What is $${command} A$ as a simplified fraction?`,
            answer,
            acceptableAnswers: [answer],
            choices: makeChoices(rng, answer, [swapped, other, upside]),
            formatConstraint: "simplified-fraction",
            hint: "Sine is opposite/hypotenuse, cosine is adjacent/hypotenuse, and tangent is opposite/adjacent.",
            steps: [
              `${which === "sin" ? "Sine" : which === "cos" ? "Cosine" : "Tangent"} uses ${ratioName}.`,
              `$${command} A = ${answer}$.`,
            ],
            diagram: {
              kind: "right-triangle",
              adjacent: String(adj),
              opposite: String(opp),
              hypotenuse: String(hyp),
              angle: "A",
            },
          },
          [
            {
              id: "trig-swapped-ratio",
              answer: swapped,
              diagnosis:
                which === "tan"
                  ? `Tangent was turned upside down. Tangent is opposite over adjacent, $\\frac{${opp}}{${adj}}$, not adjacent over opposite.`
                  : `The other leg was used. ${which === "sin" ? "Sine" : "Cosine"} is ${ratioName}, so $${command} A = ${answer}$.`,
            },
          ],
        );
      }
      const short = randInt(rng, 3, 12);
      const hyp = short * 2;
      const answer = String(hyp);
      return attachMentor(
        "trig-thirty-sixty-hypotenuse",
        {
          prompt: `In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle, the side opposite $30^\\circ$ is $${short}$. How long is the hypotenuse?`,
          answer,
          acceptableAnswers: [answer],
          choices: makeChoices(rng, answer, [String(short), String(short * 3), String(short + 1), String(hyp + short)]),
          hint: "In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle, the hypotenuse is twice the side opposite $30^\\circ$.",
          steps: [
            `The side opposite $30^\\circ$ is the short leg.`,
            `Hypotenuse $= 2 \\times ${short} = ${hyp}$.`,
          ],
          diagram: {
            kind: "right-triangle",
            adjacent: "?",
            opposite: String(short),
            hypotenuse: "?",
            angle: "30°",
          },
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`2*${short}`),
          {
            id: "trig-forgot-double-hypotenuse",
            answer: String(short),
            diagnosis: `The short leg was copied. In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle the hypotenuse is twice the side opposite $30^\\circ$.`,
          },
        ],
      );
    },
  };
}
