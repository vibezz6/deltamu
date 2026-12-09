import { coordinateFigure } from "./depthGenerators";
import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface GeometryTools {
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

export interface GeometryRamp {
  warmup: (rng: Rng) => ProblemDraft;
  mastery: (rng: Rng) => ProblemDraft;
}

function pair(x: number, y: number): string {
  return `(${x}, ${y})`;
}

function fromHundredths(hundredths: number): string {
  const whole = Math.trunc(hundredths / 100);
  const frac = hundredths % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${frac / 10}`;
  return `${whole}.${String(frac).padStart(2, "0")}`;
}

function times314(units: number): string {
  return fromHundredths(314 * units);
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

export function createGeometryRamps(tools: GeometryTools): Record<string, GeometryRamp> {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function perimeterWarmup(rng: Rng): ProblemDraft {
    const side = pick(rng, [3, 5, 6, 7, 8, 9, 10, 12]);
    const perimeter = 4 * side;
    const ans = String(perimeter);
    return attachMentor(
      "square-perimeter",
      {
        prompt: `A square has side length $${side}$. What is its perimeter?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(side * side), String(2 * side), String(side)]),
        hint: "A square has four equal sides. Perimeter is $4$ times the side.",
        steps: [
          `One side is $${side}$, and a square has $4$ sides.`,
          `Perimeter $= 4 \\times ${side} = ${perimeter}$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: side,
          h: side,
          wLabel: String(side),
          hLabel: String(side),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`4*${side}`),
        {
          id: "area-instead-of-perimeter",
          answer: String(side * side),
          diagnosis:
            "The side was squared, which is the area of the square. Perimeter adds all four equal sides.",
        },
      ],
    );
  }

  function perimeterMastery(rng: Rng): ProblemDraft {
    const rows = [
      [6, 4],
      [8, 3],
      [8, 5],
      [9, 4],
      [10, 3],
      [10, 6],
      [12, 4],
      [12, 5],
      [14, 3],
      [15, 4],
    ] as const;
    const row = pick(rng, rows);
    const length = row[0];
    const width = row[1];
    const area = length * width;
    const ans = String(width);
    return attachMentor(
      "rectangle-missing-width",
      {
        prompt: `A rectangle has area $${area}$ and length $${length}$. What is its width?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(length), String(area), String(area - length)]),
        hint: "Width = area ÷ length.",
        steps: [
          `Area $= \\text{length} \\times \\text{width}$, so width $= ${area} \\div ${length}$.`,
          `Width $= ${width}$.`,
        ],
        diagram: {
          kind: "rectangle",
          w: length,
          h: width,
          wLabel: String(length),
          hLabel: "?",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${area}/${length}`),
        {
          id: "copied-the-length",
          answer: String(length),
          diagnosis:
            "The length was copied. Divide the area by the length to find the width of the rectangle.",
        },
        {
          id: "forgot-to-divide",
          answer: String(area),
          diagnosis:
            "The area was left as the width. Divide the area by the length to find the width of the rectangle.",
        },
      ],
    );
  }

  function circlesWarmup(rng: Rng): ProblemDraft {
    const radius = randInt(rng, 2, 9);
    const diameter = radius * 2;
    const ans = String(diameter);
    return attachMentor(
      "circle-diameter",
      {
        prompt: `A circle has radius $${radius}$. What is its diameter?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(radius), String(radius * radius), String(diameter + radius)]),
        hint: "Diameter is twice the radius.",
        steps: [
          `Diameter $= 2 \\times$ radius.`,
          `$2 \\times ${radius} = ${diameter}$.`,
        ],
        diagram: { kind: "circle", radius, label: "radius" },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`2*${radius}`),
        {
          id: "copied-the-radius",
          answer: String(radius),
          diagnosis:
            "The radius was copied. The diameter reaches across the circle, so it is twice the radius.",
        },
      ],
    );
  }

  function circlesMastery(rng: Rng): ProblemDraft {
    const diameter = pick(rng, [6, 8, 10, 12, 14]);
    const radius = diameter / 2;
    const ans = times314(radius * radius);
    const usedDiameter = times314(diameter * diameter);
    const circumference = times314(2 * radius);
    const forgotSquare = times314(radius);
    return attachMentor(
      "circle-area-from-diameter",
      {
        prompt: `Find the area of a circle with diameter $${diameter}$ (use $\\pi \\approx 3.14$).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [usedDiameter, circumference, forgotSquare]),
        hint: "The radius is half the diameter. Square the radius, then multiply by $3.14$.",
        steps: [
          `Radius $= ${diameter} \\div 2 = ${radius}$.`,
          `$A = 3.14 \\times ${radius}^2 = 3.14 \\times ${radius * radius} = ${ans}$.`,
        ],
        diagram: { kind: "circle", radius, highlight: "diameter", label: `d = ${diameter}` },
        formatConstraint: "evaluated-decimal",
      },
      [
        unevaluatedDecimalSlip(`3.14*${radius}*${radius}`),
        {
          id: "squared-the-diameter",
          answer: usedDiameter,
          diagnosis: `The diameter was squared. Area uses the radius $${radius}$: $3.14 \\times ${radius * radius} = ${ans}$.`,
        },
        {
          id: "circumference-instead-of-area",
          answer: circumference,
          diagnosis: `That is the circumference, $2 \\times 3.14 \\times ${radius}$. Area squares the radius first: $3.14 \\times ${radius * radius} = ${ans}$.`,
        },
      ],
    );
  }

  function anglesWarmup(rng: Rng): ProblemDraft {
    const given = pick(rng, [20, 25, 30, 35, 40, 55, 60, 65, 70]);
    const complement = 90 - given;
    const ans = String(complement);
    return attachMentor(
      "angle-complement",
      {
        prompt: `One angle measures $${given}^\\circ$. What is its complement, in degrees?`,
        answer: ans,
        acceptableAnswers: [ans, `${ans}°`],
        choices: makeChoices(rng, ans, [String(180 - given), String(given), "90"]),
        hint: "Complementary angles add to $90^\\circ$.",
        steps: [
          `A complement makes a right angle with the given angle.`,
          `$90 - ${given} = ${complement}$.`,
        ],
        diagram: { kind: "angle", degrees: given, label: `${given}°` },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`90-${given}`),
        {
          id: "used-the-supplement",
          answer: String(180 - given),
          diagnosis: `The angle was subtracted from $180^\\circ$, which gives the supplement. A complement subtracts the given angle from $90^\\circ$ instead.`,
        },
      ],
    );
  }

  function anglesMastery(rng: Rng): ProblemDraft {
    const pairs = [
      [35, 70],
      [40, 65],
      [45, 60],
      [50, 55],
      [30, 80],
      [40, 80],
      [35, 80],
      [50, 70],
      [45, 80],
      [36, 64],
    ] as const;
    const pairAngles = pick(rng, pairs);
    const a = pairAngles[0];
    const b = pairAngles[1];
    const exterior = a + b;
    const third = 180 - exterior;
    const ans = String(exterior);
    return attachMentor(
      "triangle-exterior-angle",
      {
        prompt: `A triangle has remote interior angles $${a}^\\circ$ and $${b}^\\circ$. What is the exterior angle at the third vertex, in degrees?`,
        answer: ans,
        acceptableAnswers: [ans, `${ans}°`],
        choices: makeChoices(rng, ans, [String(third), String(a), String(180 - a)]),
        hint: "An exterior angle equals the sum of the two remote interior angles.",
        steps: [
          `The exterior angle equals $${a}^\\circ + ${b}^\\circ$.`,
          `$${a} + ${b} = ${exterior}$.`,
        ],
        diagram: {
          kind: "triangle",
          angles: { top: `${a}°`, left: `${b}°` },
          exteriorAngle: "?",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}+${b}`),
        {
          id: "reported-third-interior",
          answer: String(third),
          diagnosis: `That is the third interior angle inside the triangle. The exterior angle at that vertex equals the sum of the two remote interior angles.`,
        },
        {
          id: "copied-one-interior",
          answer: String(a),
          diagnosis: `Only one remote interior angle was used. The exterior angle at the third vertex equals the sum of both remote interior angles.`,
        },
      ],
    );
  }

  function pythagoreanWarmup(rng: Rng): ProblemDraft {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [8, 15, 17],
      [7, 24, 25],
    ] as const;
    const triple = pick(rng, triples);
    const a = triple[0];
    const b = triple[1];
    const c = triple[2];
    const ans = String(c);
    return attachMentor(
      "pythagorean-hypotenuse-friendly",
      {
        prompt: `A right triangle has legs $${a}$ and $${b}$. Find the hypotenuse.`,
        answer: ans,
        acceptableAnswers: [ans, `c = ${ans}`],
        choices: makeChoices(rng, ans, [String(a + b), String(c * c), String(c + a)]),
        hint: "Add the squares of the legs, then take the square root.",
        steps: [
          `$${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`,
          `Hypotenuse $= \\sqrt{${c * c}} = ${c}$.`,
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
          answer: String(a + b),
          diagnosis:
            "The legs were added. Square each leg, add those squares, then take the square root to find the hypotenuse.",
        },
      ],
    );
  }

  function pythagoreanMastery(rng: Rng): ProblemDraft {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [8, 15, 17],
      [7, 24, 25],
    ] as const;
    const triple = pick(rng, triples);
    const a = triple[0];
    const b = triple[1];
    const c = triple[2];
    const ans = String(b);
    return attachMentor(
      "pythagorean-missing-leg",
      {
        prompt: `A right triangle has one leg $${a}$ and hypotenuse $${c}$. Find the other leg.`,
        answer: ans,
        acceptableAnswers: [ans, `b = ${ans}`],
        choices: makeChoices(rng, ans, [String(c - a), String(c + a), String(a)]),
        hint: "The missing leg is $\\sqrt{c^2 - a^2}$.",
        steps: [
          `$${b}^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`,
          `The other leg $= \\sqrt{${b * b}} = ${b}$.`,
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
          answer: String(c - a),
          diagnosis:
            "The side lengths were subtracted. The missing leg comes from the difference of the squares, followed by a square root.",
        },
      ],
    );
  }

  function statsWarmup(rng: Rng): ProblemDraft {
    const mean = randInt(rng, 6, 14);
    const low = mean - 2;
    const mid = mean - 1;
    const high = mean + 3;
    const sum = low + mid + high;
    const ans = String(mean);
    return attachMentor(
      "stats-mean-three",
      {
        prompt: `Find the mean of $${low}, ${mid}, ${high}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(sum), String(high), String(low)]),
        hint: "Add the three numbers, then divide by $3$.",
        steps: [
          `Sum $= ${low} + ${mid} + ${high} = ${sum}$.`,
          `Mean $= ${sum} \\div 3 = ${mean}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${sum}/3`),
        {
          id: "forgot-to-divide",
          answer: String(sum),
          diagnosis:
            "The numbers were added and the sum was left as the answer. The mean divides that sum by the count of numbers.",
        },
      ],
    );
  }

  function statsMastery(rng: Rng): ProblemDraft {
    const green = pick(rng, [2, 3, 4, 5]);
    let blue = pick(rng, [3, 4, 5, 6, 7, 8]);
    if (blue === green) blue = green === 8 ? 3 : green + 1;
    const total = green + blue;
    const ans = formatFrac(blue, total);
    const event = formatFrac(green, total);
    const odds = formatFrac(blue, green);
    const oneOut = formatFrac(1, total);
    return attachMentor(
      "probability-complement",
      {
        prompt: `A bag has $${green}$ green marbles and $${blue}$ blue marbles. What is the probability of not drawing a green marble, as a simplified fraction?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [event, odds, oneOut]),
        formatConstraint: "simplified-fraction",
        hint: "Not green means every marble that is blue. Compare that count with the total.",
        steps: [
          `Total marbles $= ${green} + ${blue} = ${total}$.`,
          `$P(\\text{not green}) = \\frac{${blue}}{${total}} = ${ans}$.`,
        ],
      },
      [
        {
          id: "reported-the-event",
          answer: event,
          diagnosis: `That is the probability of green. Not green uses the other $${blue}$ marbles out of $${total}$: $${ans}$.`,
        },
        {
          id: "part-to-part-odds",
          answer: odds,
          diagnosis: `Blue was compared with green. Probability compares the favorable count with the total: $${blue}/${total} = ${ans}$.`,
        },
      ],
    );
  }

  function distanceWarmup(rng: Rng): ProblemDraft {
    const rows = [
      [1, 2, 4],
      [2, 3, 5],
      [1, 4, 6],
      [3, 2, 4],
      [2, 5, 3],
      [4, 1, 5],
      [1, 3, 7],
      [3, 5, 6],
      [2, 1, 8],
      [5, 2, 3],
    ] as const;
    const row = pick(rng, rows);
    const x1 = row[0];
    const y = row[1];
    const dx = row[2];
    const x2 = x1 + dx;
    const ans = String(dx);
    return attachMentor(
      "horizontal-distance",
      {
        prompt: `What is the distance between $(${x1}, ${y})$ and $(${x2}, ${y})$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(x2), String(dx + y), String(dx * dx)]),
        hint: "The points share a y-coordinate, so the distance is the positive difference of the x-coordinates.",
        steps: [
          `The vertical change is $0$. The horizontal change is $${x2} - ${x1} = ${dx}$.`,
          `Distance $= ${dx}$.`,
        ],
        diagram: coordinateFigure(
          [
            { x: x1, y, label: `(${x1}, ${y})` },
            { x: x2, y, label: `(${x2}, ${y})` },
          ],
          [{ x1, y1: y, x2, y2: y }],
        ),
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${x2}-${x1}`),
        {
          id: "reported-an-endpoint",
          answer: String(x2),
          diagnosis:
            "An endpoint coordinate was copied. The distance is the positive gap between the two x-coordinates.",
        },
        {
          id: "added-the-height",
          answer: String(dx + y),
          diagnosis:
            "The shared height was added to the horizontal gap. Both points sit at the same height, so the distance is only the horizontal change.",
        },
      ],
    );
  }

  function distanceMastery(rng: Rng): ProblemDraft {
    const rows = [
      [1, 2, 3, 5],
      [0, 1, 2, 4],
      [2, 0, 5, 3],
      [1, 3, 4, 6],
      [2, 1, 4, 3],
      [0, 0, 2, 3],
      [1, 1, 3, 4],
      [2, 2, 5, 4],
      [1, 4, 3, 6],
      [0, 3, 2, 5],
    ] as const;
    const row = pick(rng, rows);
    const x1 = row[0];
    const y1 = row[1];
    const mx = row[2];
    const my = row[3];
    const bx = 2 * mx - x1;
    const by = 2 * my - y1;
    const ans = pair(bx, by);
    return attachMentor(
      "endpoint-from-midpoint",
      {
        prompt: `Point $M(${mx}, ${my})$ is the midpoint of $A(${x1}, ${y1})$ and $B$. What is $B$?`,
        answer: ans,
        acceptableAnswers: [ans, `${bx}, ${by}`],
        choices: makeChoices(rng, ans, [pair(by, bx), pair(mx, my), pair(x1, y1)]),
        hint: "From $A$ to $M$ is half the trip. Travel that same change again to reach $B$.",
        steps: [
          `The change from $A$ to $M$ is $(${mx - x1}, ${my - y1})$.`,
          `Add that change to $M$: $B = (${mx} + ${mx - x1}, ${my} + ${my - y1}) = ${ans}$.`,
        ],
        diagram: coordinateFigure(
          [
            { x: x1, y: y1, label: `(${x1}, ${y1})` },
            { x: mx, y: my, label: `(${mx}, ${my})` },
          ],
          [{ x1, y1, x2: mx, y2: my }],
        ),
      },
      [
        {
          id: "swapped-coordinates",
          answer: pair(by, bx),
          diagnosis: `The coordinates of $B$ were reversed. Reflecting $A$ through $M$ lands on $${ans}$.`,
        },
        {
          id: "reported-the-midpoint",
          answer: pair(mx, my),
          diagnosis: `That is $M$, the midpoint already given. $B$ is as far past $M$ as $A$ is before it, at $${ans}$.`,
        },
      ],
    );
  }

  function parallelWarmup(rng: Rng): ProblemDraft {
    const deg = randInt(rng, 36, 70);
    const ans = String(deg);
    return attachMentor(
      "transversal-corresponding-easy",
      {
        prompt: `Two parallel lines are cut by a transversal. The marked angle is $${deg}^\\circ$. What is the corresponding angle, in degrees?`,
        answer: ans,
        acceptableAnswers: [ans, `${ans}°`],
        choices: makeChoices(rng, ans, [String(180 - deg), "90", String(deg + 10)]),
        hint: "When the lines are parallel, corresponding angles are equal.",
        steps: [
          `Corresponding angles match when the lines are parallel.`,
          `The corresponding angle is $${deg}^\\circ$.`,
        ],
        diagram: {
          kind: "transversal",
          degrees: deg,
          given: "upper-sw",
          ask: "lower-sw",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${deg}*1`),
        {
          id: "transversal-used-supplement",
          answer: String(180 - deg),
          diagnosis:
            "The supplement was used. Corresponding angles are equal when the lines are parallel. The supplement belongs to consecutive interior angles.",
        },
      ],
    );
  }

  function parallelMastery(rng: Rng): ProblemDraft {
    const deg = randInt(rng, 36, 70);
    const supp = 180 - deg;
    const ans = String(supp);
    return attachMentor(
      "transversal-consecutive-interior",
      {
        prompt: `Two parallel lines are cut by a transversal. The marked angle is $${deg}^\\circ$. What is the consecutive interior angle, in degrees?`,
        answer: ans,
        acceptableAnswers: [ans, `${ans}°`],
        choices: makeChoices(rng, ans, [String(deg), "90", String(deg + 10)]),
        hint: "Consecutive interior angles add to $180^\\circ$.",
        steps: [
          `Consecutive interior angles are supplementary.`,
          `$180 - ${deg} = ${supp}$.`,
        ],
        diagram: {
          kind: "transversal",
          degrees: deg,
          given: "upper-sw",
          ask: "lower-nw",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`180-${deg}`),
        {
          id: "transversal-copied-angle",
          answer: String(deg),
          diagnosis:
            "The marked angle was copied. Consecutive interior angles are supplementary, so they add to $180^\\circ$.",
        },
      ],
    );
  }

  function similarWarmup(rng: Rng): ProblemDraft {
    const rows = [
      [3, 4],
      [3, 5],
      [4, 5],
      [4, 6],
      [5, 4],
      [5, 6],
      [6, 4],
      [6, 5],
      [3, 7],
      [4, 7],
    ] as const;
    const row = pick(rng, rows);
    const base = row[0];
    const height = row[1];
    const largeBase = base * 2;
    const largeHeight = height * 2;
    const ans = String(largeHeight);
    return attachMentor(
      "similar-double-height",
      {
        prompt: `Two triangles are similar. The smaller has base $${base}$ and height $${height}$. The larger has base $${largeBase}$. What is the larger height?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(height), String(largeBase), String(height + 2)]),
        hint: "The larger base is twice the smaller base, so double the smaller height.",
        steps: [
          `Scale factor $= ${largeBase} \\div ${base} = 2$.`,
          `Larger height $= ${height} \\times 2 = ${largeHeight}$.`,
        ],
        diagram: {
          kind: "similar",
          leftBase: String(base),
          leftHeight: String(height),
          rightBase: String(largeBase),
          rightHeight: "?",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${height}*2`),
        {
          id: "copied-small-height",
          answer: String(height),
          diagnosis:
            "The smaller height was copied. The two bases set a scale factor, so the larger height is the smaller height times that factor.",
        },
        {
          id: "added-the-scale",
          answer: String(height + 2),
          diagnosis:
            "The scale factor was added to the smaller height. Similar sides grow by multiplying by the scale factor.",
        },
      ],
    );
  }

  function similarMastery(rng: Rng): ProblemDraft {
    const rows = [
      [3, 4, 2],
      [3, 5, 2],
      [4, 5, 2],
      [3, 4, 3],
      [4, 3, 2],
      [5, 4, 2],
      [5, 3, 3],
      [4, 5, 3],
      [6, 5, 2],
      [3, 5, 3],
    ] as const;
    const row = pick(rng, rows);
    const base = row[0];
    const height = row[1];
    const scale = row[2];
    const largeBase = base * scale;
    const largeHeight = height * scale;
    const ans = String(height);
    return attachMentor(
      "similar-smaller-height",
      {
        prompt: `Two triangles are similar. The larger has base $${largeBase}$ and height $${largeHeight}$. The smaller has base $${base}$. What is the smaller height?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(largeHeight), String(largeHeight * scale), String(base)]),
        hint: "Divide the larger height by the scale factor, larger base ÷ smaller base.",
        steps: [
          `Scale factor $= ${largeBase} \\div ${base} = ${scale}$.`,
          `Smaller height $= ${largeHeight} \\div ${scale} = ${height}$.`,
        ],
        diagram: {
          kind: "similar",
          leftBase: String(base),
          leftHeight: "?",
          rightBase: String(largeBase),
          rightHeight: String(largeHeight),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${largeHeight}/${scale}`),
        {
          id: "copied-large-height",
          answer: String(largeHeight),
          diagnosis:
            "The larger height was copied. The missing side is on the smaller triangle, so divide the larger height by the scale factor.",
        },
        {
          id: "multiplied-by-the-scale",
          answer: String(largeHeight * scale),
          diagnosis:
            "The larger height was multiplied by the scale factor. The missing side is on the smaller triangle, so divide by that scale factor.",
        },
      ],
    );
  }

  function surfaceWarmup(rng: Rng): ProblemDraft {
    const side = pick(rng, [2, 3, 4, 5, 7, 8, 9]);
    const volume = side ** 3;
    const ans = String(volume);
    return attachMentor(
      "cube-volume",
      {
        prompt: `A cube has side length $${side}$. What is its volume?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(6 * side * side), String(side * side), String(side)]),
        hint: "Volume of a cube is side × side × side.",
        steps: [
          `$V = ${side} \\times ${side} \\times ${side}$.`,
          `$V = ${volume}$.`,
        ],
        diagram: {
          kind: "prism",
          length: String(side),
          width: String(side),
          height: String(side),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${side}^3`),
        {
          id: "surface-instead-of-volume",
          answer: String(6 * side * side),
          diagnosis:
            "That is the surface area of the six faces. Volume is the space inside the cube, the side length used as a factor three times.",
        },
      ],
    );
  }

  function surfaceMastery(rng: Rng): ProblemDraft {
    const prisms = [
      [2, 3, 4],
      [2, 4, 5],
      [3, 3, 4],
      [2, 3, 5],
      [3, 4, 2],
      [2, 5, 3],
      [4, 5, 2],
      [3, 5, 4],
      [4, 3, 5],
      [5, 2, 4],
    ] as const;
    const prism = pick(rng, prisms);
    const length = prism[0];
    const width = prism[1];
    const height = prism[2];
    const volume = length * width * height;
    const base = length * width;
    const ans = String(height);
    return attachMentor(
      "prism-missing-height",
      {
        prompt: `A rectangular prism has volume $${volume}$, length $${length}$, and width $${width}$. What is its height?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(base), String(volume), String(length)]),
        hint: "Height = volume ÷ (length × width).",
        steps: [
          `The base area is $${length} \\times ${width} = ${base}$.`,
          `Height $= ${volume} \\div ${base} = ${height}$.`,
        ],
        diagram: {
          kind: "prism",
          length: String(length),
          width: String(width),
          height: "?",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${volume}/${base}`),
        {
          id: "reported-the-base",
          answer: String(base),
          diagnosis:
            "That is the area of the base. The height comes from dividing the volume by the area of that base.",
        },
        {
          id: "copied-the-volume",
          answer: String(volume),
          diagnosis:
            "The volume was copied. Divide the volume by the area of the base to find the height of the prism.",
        },
      ],
    );
  }

  function trigWarmup(rng: Rng): ProblemDraft {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
      [7, 24, 25],
      [20, 21, 29],
    ] as const;
    const triple = pick(rng, triples);
    const opp = triple[0];
    const adj = triple[1];
    const hyp = triple[2];
    const ans = formatFrac(opp, hyp);
    return attachMentor(
      "trig-sine-ratio",
      {
        prompt: `In a right triangle, $\\angle A$ has opposite side $${opp}$, adjacent side $${adj}$, and hypotenuse $${hyp}$. What is $\\sin A$ as a simplified fraction?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [formatFrac(adj, hyp), formatFrac(opp, adj), formatFrac(hyp, opp)]),
        formatConstraint: "simplified-fraction",
        hint: "Sine is opposite over hypotenuse.",
        steps: [
          `Sine uses opposite over hypotenuse.`,
          `$\\sin A = \\frac{${opp}}{${hyp}} = ${ans}$.`,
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
          id: "trig-used-cosine",
          answer: formatFrac(adj, hyp),
          diagnosis: `The adjacent side was used. Sine is opposite over hypotenuse: $\\frac{${opp}}{${hyp}} = ${ans}$.`,
        },
        {
          id: "trig-inverted-sine",
          answer: formatFrac(hyp, opp),
          diagnosis: `The ratio was turned upside down. Sine is opposite over hypotenuse, $\\frac{${opp}}{${hyp}}$, not hypotenuse over opposite.`,
        },
      ],
    );
  }

  function trigMastery(rng: Rng): ProblemDraft {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
      [7, 24, 25],
      [20, 21, 29],
    ] as const;
    const triple = pick(rng, triples);
    const opp = triple[0];
    const adj = triple[1];
    const hyp = triple[2];
    const scale = randInt(rng, 2, 3);
    const oppS = opp * scale;
    const adjS = adj * scale;
    const hypS = hyp * scale;
    const ans = String(adjS);
    return attachMentor(
      "trig-cosine-side",
      {
        prompt: `A right triangle has hypotenuse $${hypS}$. For $\\angle A$, $\\cos A = \\frac{${adj}}{${hyp}}$. What is the side adjacent to $\\angle A$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(oppS), String(hypS), String(adj)]),
        hint: "Adjacent = cosine × hypotenuse.",
        steps: [
          `Multiply the cosine by the hypotenuse.`,
          `$\\frac{${adj}}{${hyp}} \\times ${hypS} = ${adjS}$.`,
        ],
        diagram: {
          kind: "right-triangle",
          adjacent: "?",
          opposite: "?",
          hypotenuse: String(hypS),
          angle: "A",
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`(${adj}/${hyp})*${hypS}`),
        {
          id: "reported-the-opposite",
          answer: String(oppS),
          diagnosis:
            "The opposite side was used. Cosine names the adjacent side, so multiply the cosine by the hypotenuse.",
        },
        {
          id: "copied-the-numerator",
          answer: String(adj),
          diagnosis:
            "The numerator of the cosine was copied. Multiply that ratio by the hypotenuse to get the adjacent side.",
        },
      ],
    );
  }

  return {
    "perimeter-area": { warmup: perimeterWarmup, mastery: perimeterMastery },
    circles: { warmup: circlesWarmup, mastery: circlesMastery },
    "angles-triangles": { warmup: anglesWarmup, mastery: anglesMastery },
    "pythagorean-theorem": { warmup: pythagoreanWarmup, mastery: pythagoreanMastery },
    "stats-probability": { warmup: statsWarmup, mastery: statsMastery },
    "distance-midpoint": { warmup: distanceWarmup, mastery: distanceMastery },
    "parallel-transversals": { warmup: parallelWarmup, mastery: parallelMastery },
    "similar-triangles": { warmup: similarWarmup, mastery: similarMastery },
    "surface-area-volume": { warmup: surfaceWarmup, mastery: surfaceMastery },
    "right-triangle-trig": { warmup: trigWarmup, mastery: trigMastery },
  };
}
