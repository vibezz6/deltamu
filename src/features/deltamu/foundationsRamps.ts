import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export interface FoundationsTools {
  gcd: (a: number, b: number) => number;
  lcm: (a: number, b: number) => number;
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

export interface FoundationsRamp {
  warmup: (rng: Rng) => ProblemDraft;
  mastery: (rng: Rng) => ProblemDraft;
}

/** Families the random pool never draws. Callers pin them by pattern id. */
export interface ForcedFoundationFamilies {
  "place-value-expanded": (rng: Rng) => ProblemDraft;
  "equivalent-numerator": (rng: Rng) => ProblemDraft;
}

export interface FoundationsRampSet {
  ramps: Record<string, FoundationsRamp>;
  forced: ForcedFoundationFamilies;
}

function withCommas(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function latexInt(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "{,}");
}

function fromTenths(tenths: number): string {
  const whole = Math.trunc(tenths / 10);
  return `${whole}.${Math.abs(tenths % 10)}`;
}

function fromPlaces(numer: number, places: number): string {
  const scale = 10 ** places;
  const whole = Math.trunc(numer / scale);
  const frac = numer % scale;
  const digits = String(frac).padStart(places, "0").replace(/0+$/, "");
  return digits.length > 0 ? `${whole}.${digits}` : String(whole);
}

function distinctDigits(rng: Rng, count: number): number[] {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = current;
  }
  return pool.slice(0, count);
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

export function createFoundationsRamps(tools: FoundationsTools): FoundationsRampSet {
  const { gcd, lcm, randInt, pick, makeChoices, attachMentor, formatFrac, formatLinear } = tools;

  function placeQuestion(
    rng: Rng,
    patternId: string,
    digit: number,
    num: number,
    place: number,
    placeName: string,
    wrongPlace: number,
    otherPlace: number,
  ): ProblemDraft {
    const value = digit * place;
    const ans = String(value);
    const face = String(digit);
    const wrong = String(digit * wrongPlace);
    const fartherValue = String(digit * otherPlace);
    return attachMentor(
      patternId,
      {
        prompt: `What is the value of the digit $${digit}$ in $${withCommas(num)}$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [face, wrong, fartherValue]),
        hint: `The ${placeName} place is worth $${latexInt(place)}$ each.`,
        steps: [
          `In $${withCommas(num)}$, the digit $${digit}$ is in the ${placeName} place.`,
          `$${digit} \\times ${latexInt(place)} = ${latexInt(value)}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${digit}*${place}`),
        {
          id: "read-face-value",
          answer: face,
          diagnosis: `That digit was read as its face value instead of its place value. Because it sits in the ${placeName} place, multiply the digit by the value of that column.`,
        },
        {
          id: "wrong-place-column",
          answer: wrong,
          diagnosis: `That digit was placed in the wrong column. Count from the ones place to reach the ${placeName} column and multiply the digit by that place value.`,
        },
      ],
    );
  }

  function placeValueWarmup(rng: Rng): ProblemDraft {
    const [hundreds, tens, ones] = distinctDigits(rng, 3);
    const num = hundreds! * 100 + tens! * 10 + ones!;
    if (rng() < 0.5) {
      return placeQuestion(rng, "place-value-hundreds", hundreds!, num, 100, "hundreds", 10, 1000);
    }
    return placeQuestion(rng, "place-value-tens", tens!, num, 10, "tens", 100, 1000);
  }

  function placeValueMastery(rng: Rng): ProblemDraft {
    if (rng() < 0.5) {
      const [tenTh, thousands, hundreds, tens, ones] = distinctDigits(rng, 5);
      const num =
        tenTh! * 10000 + thousands! * 1000 + hundreds! * 100 + tens! * 10 + ones!;
      return placeQuestion(
        rng,
        "place-value-ten-thousands",
        tenTh!,
        num,
        10000,
        "ten-thousands",
        1000,
        100000,
      );
    }
    const [hunTh, tenTh, thousands, hundreds, tens, ones] = distinctDigits(rng, 6);
    const num =
      hunTh! * 100000 +
      tenTh! * 10000 +
      thousands! * 1000 +
      hundreds! * 100 +
      tens! * 10 +
      ones!;
    if (rng() < 0.5) {
      return placeQuestion(
        rng,
        "place-value-hundred-thousands",
        hunTh!,
        num,
        100000,
        "hundred-thousands",
        10000,
        1000,
      );
    }
    return placeQuestion(
      rng,
      "place-value-ten-thousands",
      tenTh!,
      num,
      10000,
      "ten-thousands",
      100000,
      1000,
    );
  }

  function multiDigitWarmup(rng: Rng): ProblemDraft {
    if (rng() < 0.5) {
      const a = randInt(rng, 12, 99);
      const b = randInt(rng, 2, 9);
      const prod = a * b;
      const ans = String(prod);
      return attachMentor(
        "multi-digit-multiply-small",
        {
          prompt: `Compute $${a} \\times ${b}$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(a * (b - 1)), String(a + b), String(a * (b + 1))]),
          hint: `Multiply $${a}$ by $${b}$ in one step.`,
          steps: [
            `$${a} \\times ${b}$ is $${a}$ added $${b}$ times.`,
            `$${a} \\times ${b} = ${prod}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}*${b}`),
          {
            id: "dropped-ones-partial",
            answer: String(a * (b - 1)),
            diagnosis: `The product used $${b - 1}$ instead of $${b}$. $${a} \\times ${b}$ is $${prod}$, which is $${a}$ more.`,
          },
        ],
      );
    }
    const a = randInt(rng, 30, 99);
    const b = randInt(rng, 12, a - 1);
    const diff = a - b;
    const ans = String(diff);
    return attachMentor(
      "multi-digit-subtract-small",
      {
        prompt: `Compute $${a} - ${b}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(diff + 10), String(a + b), String(diff + 1)]),
        hint: `Subtract the ones first, then the tens. The difference stays positive.`,
        steps: [
          `Line the digits of $${a}$ above $${b}$.`,
          `$${a} - ${b} = ${diff}$ (check: $${diff} + ${b} = ${a}$).`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}-${b}`),
        {
          id: "regroup-off-by-ten",
          answer: String(diff + 10),
          diagnosis: `A ten was dropped while subtracting. $${a} - ${b}$ is $${diff}$, which is $10$ less than this result.`,
        },
      ],
    );
  }

  function multiDigitMastery(rng: Rng): ProblemDraft {
    if (rng() < 0.5) {
      const a = randInt(rng, 100, 999);
      const b = randInt(rng, 12, 99);
      const prod = a * b;
      const partial = a * (b - 10);
      const ans = String(prod);
      return attachMentor(
        "multi-digit-multiply-large",
        {
          prompt: `Compute $${a} \\times ${b}$.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: makeChoices(rng, ans, [String(partial), String(a * 10), String(prod + a)]),
          hint: `Split $${b}$ into tens and ones, multiply each part by $${a}$, then add.`,
          steps: [
            `$${a} \\times ${b - (b % 10)} = ${a * (b - (b % 10))}$ and $${a} \\times ${b % 10} = ${a * (b % 10)}$.`,
            `Add the partial products: $${prod}$.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        [
          unevaluatedIntegerSlip(`${a}*${b}`),
          {
            id: "dropped-ones-partial",
            answer: String(partial),
            diagnosis: `Only part of $${b}$ was multiplied. The ones still have to be included: $${a} \\times ${b} = ${prod}$.`,
          },
        ],
      );
    }
    const aHundreds = randInt(rng, 2, 9);
    const bHundreds = randInt(rng, 1, aHundreds - 1);
    const aTens = randInt(rng, 0, 9);
    const bTens = randInt(rng, 0, 9);
    const aOnes = randInt(rng, 0, 8);
    const bOnes = randInt(rng, aOnes + 1, 9);
    const a = aHundreds * 100 + aTens * 10 + aOnes;
    const b = bHundreds * 100 + bTens * 10 + bOnes;
    const diff = a - b;
    const ans = String(diff);
    return attachMentor(
      "multi-digit-subtract-regroup",
      {
        prompt: `Compute $${a} - ${b}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(diff + 10), String(diff + 100), String(a + b)]),
        hint: `The ones digit of $${a}$ is smaller than the ones digit of $${b}$, so regroup before subtracting.`,
        steps: [
          `Regroup: the ones column $${aOnes}$ cannot cover $${bOnes}$ without borrowing.`,
          `$${a} - ${b} = ${diff}$ (check: $${diff} + ${b} = ${a}$).`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}-${b}`),
        {
          id: "regroup-off-by-ten",
          answer: String(diff + 10),
          diagnosis: `A ten was dropped while regrouping. $${a} - ${b}$ is $${diff}$, which is $10$ less than this result.`,
        },
      ],
    );
  }

  function factorsWarmup(rng: Rng): ProblemDraft {
    const g = pick(rng, [2, 3, 4, 5, 6]);
    const k = pick(rng, [2, 3, 4]);
    const a = g;
    const b = g * k;
    const ans = String(gcd(a, b));
    const multiple = String(lcm(a, b));
    return attachMentor(
      "factors-gcf-easy",
      {
        prompt: `Find the Greatest Common Factor: $\\text{GCF}(${a}, ${b})$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [multiple, String(a * b), "1"]),
        hint: `$${a}$ divides $${b}$, so the greatest common factor is $${a}$ itself.`,
        steps: [
          `$${b} = ${a} \\times ${k}$, so $${a}$ is a factor of both numbers.`,
          `No larger factor of $${a}$ can divide both, so $\\text{GCF}(${a}, ${b}) = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${b}/${k}`),
        {
          id: "lcm-instead-of-gcf",
          answer: multiple,
          diagnosis:
            "That is the least common multiple, not the greatest common factor. One number already divides the other, so $\\text{GCF}$ is the smaller of the two.",
        },
      ],
    );
  }

  function factorsMastery(rng: Rng): ProblemDraft {
    const triples = [
      [4, 6, 8],
      [6, 8, 12],
      [4, 6, 9],
      [6, 10, 15],
      [8, 12, 18],
      [9, 12, 18],
      [4, 10, 15],
      [6, 8, 9],
      [10, 12, 15],
      [8, 10, 12],
    ] as const;
    const triple = pick(rng, triples);
    const a = triple[0];
    const b = triple[1];
    const c = triple[2];
    const ansNum = lcm(lcm(a, b), c);
    const shared = gcd(gcd(a, b), c);
    const ans = String(ansNum);
    return attachMentor(
      "factors-lcm-three",
      {
        prompt: `Find the Least Common Multiple: $\\text{LCM}(${a}, ${b}, ${c})$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(a * b * c), String(a + b + c), String(shared)]),
        hint: `Take the LCM of the first pair, then the LCM of that result with $${c}$.`,
        steps: [
          `$\\text{LCM}(${a}, ${b}) = ${lcm(a, b)}$.`,
          `$\\text{LCM}(${lcm(a, b)}, ${c}) = ${ansNum}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${lcm(a, b)}*${c}/${gcd(lcm(a, b), c)}`),
        {
          id: "product-instead-of-lcm",
          answer: String(a * b * c),
          diagnosis:
            "The three numbers were multiplied. Their product is a common multiple, but $\\text{LCM}$ is the smallest positive integer that is a multiple of every number in the list.",
        },
        {
          id: "gcf-instead-of-lcm",
          answer: String(shared),
          diagnosis:
            "That is the greatest common factor of the three numbers. $\\text{LCM}$ is the smallest positive integer that is a multiple of all three.",
        },
      ],
    );
  }

  function integersWarmup(rng: Rng): ProblemDraft {
    const start = randInt(rng, 0, 6);
    const move = randInt(rng, 1, 5);
    const end = start + move;
    const ans = String(end);
    const wrongWay = String(start - move);
    return attachMentor(
      "number-line-move-right-small",
      {
        prompt: `Start at $${start}$ on a number line and move $${move}$ units to the right. Where do you land?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [wrongWay, String(-end), String(end + 1)]),
        hint: "Moving right adds the number of units to the starting point.",
        steps: [
          `Moving right means add: $${start} + ${move}$.`,
          `$${start} + ${move} = ${end}$.`,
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
          answer: wrongWay,
          diagnosis:
            "The move went left, which subtracts. Moving right means adding the given number of units to the starting point on the number line.",
        },
      ],
    );
  }

  function integersMastery(rng: Rng): ProblemDraft {
    const start = randInt(rng, 1, 8);
    const extra = randInt(rng, 1, 9);
    const move = start + extra;
    const end = start - move;
    const ans = String(end);
    const wrongWay = String(start + move);
    return attachMentor(
      "number-line-cross-zero-left",
      {
        prompt: `Start at $${start}$ on a number line and move $${move}$ units to the left. Where do you land?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [wrongWay, String(Math.abs(end)), String(end - 1)]),
        hint: "Moving left subtracts. Count past 0 when the move is longer than the start.",
        steps: [
          `Moving left means subtract: $${start} - ${move}$.`,
          `The move passes 0 and lands at $${end}$.`,
        ],
        diagram: {
          kind: "number-line",
          min: Math.min(start, end, 0) - 1,
          max: Math.max(start, end, 0) + 1,
          zero: true,
          points: [{ at: start, label: String(start) }],
          hop: { from: start, to: end, label: `-${move}` },
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${start}-${move}`),
        {
          id: "moved-right",
          answer: wrongWay,
          diagnosis:
            "The move went right, which adds. Moving left means subtracting the given number of units from the starting point, even when the path crosses zero.",
        },
      ],
    );
  }

  function fractionMeaningWarmup(rng: Rng): ProblemDraft {
    const bases: readonly (readonly [number, number])[] = [
      [1, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
      [1, 5],
      [2, 5],
      [3, 5],
      [1, 6],
      [5, 6],
    ];
    const pair = pick(rng, bases);
    const n = pair[0];
    const d = pair[1];
    const bigN = n * 2;
    const bigD = d * 2;
    const ans = formatFrac(n, d);
    const numeratorOnly = formatFrac(n, bigD);
    const doubledTop = formatFrac(bigN, d);
    return attachMentor(
      "simplify-fraction-easy",
      {
        prompt: `Simplify $\\frac{${bigN}}{${bigD}}$ to lowest terms.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [numeratorOnly, doubledTop, formatFrac(n + 1, d + 1)]),
        formatConstraint: "simplified-fraction",
        hint: `Both $${bigN}$ and $${bigD}$ are divisible by $2$.`,
        steps: [
          `$\\text{GCF}(${bigN}, ${bigD}) = 2$.`,
          `$\\frac{${bigN} \\div 2}{${bigD} \\div 2} = ${ans}$.`,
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
          answer: numeratorOnly,
          diagnosis:
            "Only the numerator was divided by the common factor. The denominator has to be divided by that same factor before the fraction is in lowest terms.",
        },
      ],
    );
  }

  function fractionMeaningMastery(rng: Rng): ProblemDraft {
    const rows: readonly (readonly [number, number, number])[] = [
      [1, 2, 6],
      [1, 3, 4],
      [2, 3, 4],
      [1, 4, 3],
      [3, 4, 2],
      [2, 5, 3],
      [3, 5, 2],
      [1, 6, 3],
      [5, 6, 2],
      [3, 8, 2],
    ];
    const row = pick(rng, rows);
    const n = row[0];
    const d = row[1];
    const k = row[2];
    const target = d * k;
    const numerator = n * k;
    const ans = String(numerator);
    return attachMentor(
      "equivalent-numerator",
      {
        prompt: `What numerator makes $\\frac{?}{${target}} = \\frac{${n}}{${d}}$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(n), String(target), String(n * d)]),
        formatConstraint: "evaluated-integer",
        hint: `$${d} \\times ${k} = ${target}$, so multiply the numerator by $${k}$ as well.`,
        steps: [
          `The denominator grew by a factor of $${k}$: $${d} \\times ${k} = ${target}$.`,
          `Multiply the numerator by the same factor: $${n} \\times ${k} = ${numerator}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [{ parts: d, filled: n }],
        },
      },
      [
        unevaluatedIntegerSlip(`${n}*${k}`),
        {
          id: "copied-numerator",
          answer: String(n),
          diagnosis:
            "The original numerator was copied onto the new denominator. The denominator was multiplied by a factor, so the numerator has to be multiplied by that same factor.",
        },
      ],
    );
  }

  function fractionMulWarmup(rng: Rng): ProblemDraft {
    const dens = [2, 3, 4, 5, 6];
    const d1 = pick(rng, dens);
    const d2 = pick(
      rng,
      dens.filter((den) => den !== d1),
    );
    const ans = formatFrac(1, d1 * d2);
    const added = formatFrac(1, d1 + d2);
    const firstOnly = formatFrac(1, d1);
    const secondOnly = formatFrac(1, d2);
    return attachMentor(
      "fraction-multiply-unit",
      {
        prompt: `Multiply: $\\frac{1}{${d1}} \\times \\frac{1}{${d2}}$ (simplified).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [added, firstOnly, secondOnly, formatFrac(d1, d2)]),
        formatConstraint: "simplified-fraction",
        hint: "Multiply the denominators. The numerator stays $1$.",
        steps: [
          `$\\frac{1 \\times 1}{${d1} \\times ${d2}} = \\frac{1}{${d1 * d2}}$.`,
          `That fraction is already simplified: $${ans}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [
            { parts: d1, filled: 1 },
            { parts: d2, filled: 1 },
          ],
        },
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "added-denominators",
          answer: added,
          diagnosis:
            "The denominators were added. Multiplication multiplies the bottoms together and leaves the numerator as one part of that product.",
        },
      ],
    );
  }

  function fractionDivMastery(rng: Rng): ProblemDraft {
    const rows: readonly (readonly [number, number, number, number])[] = [
      [1, 2, 1, 3],
      [2, 3, 1, 4],
      [3, 4, 1, 2],
      [2, 5, 1, 3],
      [3, 5, 2, 3],
      [4, 5, 2, 3],
      [3, 4, 2, 5],
      [5, 6, 1, 4],
      [2, 3, 3, 5],
      [4, 5, 3, 4],
    ];
    const row = pick(rng, rows);
    const n1 = row[0];
    const d1 = row[1];
    const n2 = row[2];
    const d2 = row[3];
    const num = n1 * d2;
    const den = d1 * n2;
    const ans = formatFrac(num, den);
    const forgot = formatFrac(n1 * n2, d1 * d2);
    const inverted = formatFrac(d1 * n2, n1 * d2);
    return attachMentor(
      "fraction-divide-reciprocal",
      {
        prompt: `Divide: $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$ (simplified).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [forgot, inverted, formatFrac(num + 1, den), formatFrac(num, den + 1)]),
        formatConstraint: "simplified-fraction",
        hint: "Keep the first fraction, flip the second, then multiply.",
        steps: [
          `Multiply by the reciprocal: $\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}} = \\frac{${num}}{${den}}$.`,
          `Simplified: $${ans}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [
            { parts: d1, filled: n1 },
            { parts: d2, filled: n2 },
          ],
        },
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "forgot-reciprocal",
          answer: forgot,
          diagnosis:
            "The fractions were multiplied straight across. Division flips the second fraction first, then multiplies, so the quotient is not that straight product.",
        },
        {
          id: "inverted-first-fraction",
          answer: inverted,
          diagnosis:
            "The first fraction was flipped instead of the second. Keep the first fraction and multiply by the reciprocal of the second fraction.",
        },
      ],
    );
  }

  function decimalWarmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 9);
    const b = randInt(rng, 1, 9);
    const tenths = a + b;
    const ans = fromTenths(tenths);
    const asWhole = String(tenths);
    const asHundredths = fromPlaces(tenths, 2);
    return attachMentor(
      "decimal-add-tenths",
      {
        prompt: `Compute $0.${a} + 0.${b}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [asWhole, asHundredths, fromTenths(tenths + 1)]),
        hint: "Add the tenths digits, then write the sum with one decimal place.",
        steps: [
          `Add the tenths: $${a} + ${b} = ${tenths}$.`,
          `${tenths} tenths is $${ans}$.`,
        ],
        formatConstraint: "evaluated-decimal",
        diagram: {
          kind: "number-line",
          min: 0,
          max: Math.max(1, Math.ceil(tenths / 10)),
          zero: true,
          points: [{ at: a / 10, label: `0.${a}` }],
          hop: { from: a / 10, to: tenths / 10, label: `+0.${b}` },
        },
      },
      [
        unevaluatedDecimalSlip(`0.${a}+0.${b}`),
        {
          id: "dropped-decimal-point",
          answer: asWhole,
          diagnosis: `The tenths were added and the decimal point was dropped. $${a} + ${b} = ${tenths}$ tenths, which is $${ans}$, not $${tenths}$.`,
        },
      ],
    );
  }

  function decimalMastery(rng: Rng): ProblemDraft {
    const t = randInt(rng, 2, 9);
    const tens = randInt(rng, 1, 9);
    const ones = randInt(rng, 1, 9);
    const h = tens * 10 + ones;
    const product = t * h;
    const ans = fromPlaces(product, 3);
    const twoPlaces = fromPlaces(product, 2);
    const fourPlaces = fromPlaces(product, 4);
    return attachMentor(
      "decimal-multiply-places",
      {
        prompt: `Compute $0.${t} \\times 0.${tens}${ones}$.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [twoPlaces, fourPlaces, String(t + h)]),
        hint: "Multiply the digits, then count $1 + 2 = 3$ decimal places from the right.",
        steps: [
          `Multiply the digits: $${t} \\times ${h} = ${product}$.`,
          `Three decimal places give $${ans}$.`,
        ],
        formatConstraint: "evaluated-decimal",
        diagram: {
          kind: "number-line",
          min: 0,
          max: 1,
          zero: true,
          points: [{ at: t / 10, label: `0.${t}` }],
        },
      },
      [
        unevaluatedDecimalSlip(`0.${t}*0.${tens}${ones}`),
        {
          id: "counted-two-decimal-places",
          answer: twoPlaces,
          diagnosis: `Only two decimal places were counted. $0.${t}$ has one place and $0.${tens}${ones}$ has two, so the product needs $3$ places: $${ans}$.`,
        },
      ],
    );
  }

  function fractionToDecimalWarmup(rng: Rng): ProblemDraft {
    const bank: readonly (readonly [number, number, string])[] = [
      [1, 2, "0.5"],
      [1, 5, "0.2"],
      [2, 5, "0.4"],
      [3, 5, "0.6"],
      [4, 5, "0.8"],
      [1, 10, "0.1"],
      [3, 10, "0.3"],
      [7, 10, "0.7"],
      [9, 10, "0.9"],
    ];
    const row = pick(rng, bank);
    const n = row[0];
    const d = row[1];
    const dec = row[2];
    const digits = dec.slice(2);
    const shifted = `0.0${digits}`;
    const dropped = digits;
    return attachMentor(
      "fraction-to-decimal-easy",
      {
        prompt: `Convert $\\frac{${n}}{${d}}$ to a decimal.`,
        answer: dec,
        acceptableAnswers: [dec],
        choices: makeChoices(rng, dec, [shifted, dropped, formatFrac(d, n)]),
        formatConstraint: "decimal",
        hint: `Divide $${n}$ by $${d}$.`,
        steps: [
          `$\\frac{${n}}{${d}} = ${n} \\div ${d}$.`,
          `$${n} \\div ${d} = ${dec}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [{ parts: d, filled: n }],
        },
      },
      [
        {
          id: "shifted-decimal",
          answer: shifted,
          diagnosis:
            "The decimal point moved one place too far. Dividing the numerator by the denominator puts the point one place closer to the leading digit.",
        },
      ],
    );
  }

  function decimalToFractionMastery(rng: Rng): ProblemDraft {
    const bank: readonly (readonly [string, number, number])[] = [
      ["0.15", 3, 20],
      ["0.25", 1, 4],
      ["0.35", 7, 20],
      ["0.45", 9, 20],
      ["0.55", 11, 20],
      ["0.65", 13, 20],
      ["0.75", 3, 4],
      ["0.85", 17, 20],
      ["0.08", 2, 25],
      ["0.12", 3, 25],
      ["0.16", 4, 25],
      ["0.24", 6, 25],
      ["0.36", 9, 25],
    ];
    const row = pick(rng, bank);
    const dec = row[0];
    const n = row[1];
    const d = row[2];
    const ans = `${n}/${d}`;
    const digits = Math.round(Number(dec) * 100);
    const overTen = formatFrac(digits, 10);
    const reciprocal = formatFrac(d, n);
    return attachMentor(
      "decimal-to-fraction-hundredths",
      {
        prompt: `Write $${dec}$ as a simplified fraction.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [overTen, reciprocal, formatFrac(n, d + 1)]),
        formatConstraint: "simplified-fraction",
        hint: `Write $${dec}$ over $100$, then divide the top and bottom by their greatest common factor.`,
        steps: [
          `$${dec} = \\frac{${digits}}{100}$.`,
          `Divide the top and bottom by their GCF to get $${ans}$.`,
        ],
      },
      [
        unreducedFractionSlip(ans),
        {
          id: "decimal-over-ten",
          answer: overTen,
          diagnosis:
            "The hundredths were written over ten instead of one hundred. Write the decimal over one hundred, then divide the top and bottom by their greatest common factor.",
        },
        {
          id: "reciprocal-of-decimal",
          answer: reciprocal,
          diagnosis:
            "The fraction was turned upside down. The decimal names how many parts sit in the whole, and the reciprocal swaps those two counts.",
        },
      ],
    );
  }

  function ratiosWarmup(rng: Rng): ProblemDraft {
    const hours = pick(rng, [2, 3, 4, 5]);
    const rate = pick(rng, [8, 12, 15, 20, 25, 30]);
    const miles = rate * hours;
    const ans = String(rate);
    return attachMentor(
      "unit-rate-speed",
      {
        prompt: `A car travels $${miles}$ miles in $${hours}$ hours. What is the speed in miles per hour?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(miles - hours), String(miles + hours), String(rate + hours)]),
        hint: "Unit rate = total miles ÷ hours.",
        steps: [
          `Divide miles by hours: $${miles} \\div ${hours}$.`,
          `The speed is $${rate}$ miles per hour.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: String(miles),
          segments: Array.from({ length: hours }, () => ({ size: 1, label: "hour" })),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${miles}/${hours}`),
        {
          id: "subtracted-instead-of-divided",
          answer: String(miles - hours),
          diagnosis:
            "The hours were subtracted from the miles. A unit rate divides the total distance by the time, which gives the speed in miles per hour.",
        },
      ],
    );
  }

  function ratiosMastery(rng: Rng): ProblemDraft {
    const count = pick(rng, [4, 5, 6, 8]);
    const unit = pick(rng, [3, 4, 5, 6, 7]);
    const other = pick(rng, [2, 3, 7, 9]);
    const total = unit * count;
    const cost = unit * other;
    const ans = String(cost);
    return attachMentor(
      "unit-rate-scale",
      {
        prompt: `$${count}$ tickets cost $\\$${total}$. At that same rate, what do $${other}$ tickets cost, in dollars?`,
        answer: ans,
        acceptableAnswers: [ans, `$${ans}`],
        choices: makeChoices(rng, ans, [String(total), String(unit), String(total * other)]),
        hint: "Find the price of one ticket, then multiply by the new count.",
        steps: [
          `One ticket costs $${total} \\div ${count} = ${unit}$ dollars.`,
          `$${other}$ tickets cost $${unit} \\times ${other} = ${cost}$ dollars.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: String(total),
          segments: Array.from({ length: count }, () => ({ size: 1, label: "ticket" })),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${total}/${count}*${other}`),
        {
          id: "reused-pack-price",
          answer: String(total),
          diagnosis:
            "The pack price was reused. Find the price of one ticket, then multiply by the number of tickets asked for.",
        },
      ],
    );
  }

  function proportionsWarmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 9);
    let b = randInt(rng, 2, 9);
    if (b === a) b = a === 9 ? 2 : a + 1;
    const x = a * 2;
    const d = b * 2;
    const ans = String(x);
    return attachMentor(
      "proportion-double",
      {
        prompt: `Solve for $x$: $\\frac{${a}}{${b}} = \\frac{x}{${d}}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(a), String(d), String(a + b), String(x + 1)]),
        hint: `$${b}$ doubled is $${d}$, so double $${a}$ as well.`,
        steps: [
          `The denominator doubled: $${b} \\times 2 = ${d}$.`,
          `Double the numerator: $x = ${a} \\times 2 = ${x}$.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: String(d),
          segments: [
            { size: a, label: "top" },
            { size: b, label: "bottom" },
          ],
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${a}*2`),
        {
          id: "added-the-scale-gap",
          answer: String(a + b),
          diagnosis:
            "The gap between the two denominators was added to the numerator. The denominator doubled, so the numerator doubles by that same factor.",
        },
      ],
    );
  }

  function proportionsMastery(rng: Rng): ProblemDraft {
    const bank = [
      { a: 2, c: 4, d: 10 },
      { a: 3, c: 6, d: 8 },
      { a: 4, c: 2, d: 7 },
      { a: 6, c: 3, d: 5 },
      { a: 5, c: 2, d: 6 },
      { a: 8, c: 4, d: 9 },
      { a: 3, c: 2, d: 8 },
      { a: 6, c: 4, d: 10 },
      { a: 9, c: 3, d: 4 },
      { a: 4, c: 6, d: 9 },
    ] as const;
    const row = pick(rng, bank);
    const x = (row.a * row.d) / row.c;
    const ans = String(x);
    return attachMentor(
      "proportion-unknown-denominator",
      {
        prompt: `Solve for $x$: $\\frac{${row.a}}{x} = \\frac{${row.c}}{${row.d}}$.`,
        answer: ans,
        acceptableAnswers: [ans, `x = ${ans}`],
        choices: makeChoices(rng, ans, [String(row.a * row.d), String(row.a * row.c), String(row.d)]),
        hint: "Cross-multiply, then divide by the coefficient of $x$.",
        steps: [
          `Cross-multiply: $${row.a} \\times ${row.d} = ${row.c} \\times x$.`,
          `$x = ${row.a * row.d} \\div ${row.c} = ${x}$.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: String(row.d),
          segments: [
            { size: row.c, label: "part" },
            { size: row.d - row.c, label: "rest" },
          ],
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${row.a}*${row.d}/${row.c}`),
        {
          id: "forgot-to-divide",
          answer: String(row.a * row.d),
          diagnosis:
            "The cross product was left as the answer. Divide that product by the coefficient of $x$ to finish solving the proportion.",
        },
      ],
    );
  }

  function percentWarmup(rng: Rng): ProblemDraft {
    const pct = pick(rng, [10, 50]);
    const whole = pick(rng, [20, 40, 60, 80, 120, 200]);
    const part = (pct * whole) / 100;
    const ans = String(part);
    return attachMentor(
      "percent-of-friendly",
      {
        prompt: `What is $${pct}\\%$ of $${whole}$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(pct * whole), String(part + whole), String(whole)]),
        hint: pct === 50 ? "50% is half of the whole." : "10% is the whole divided by 10.",
        steps: [
          `$${pct}\\% = \\frac{${pct}}{100}$.`,
          `$\\frac{${pct}}{100} \\times ${whole} = ${part}$.`,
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
        unevaluatedIntegerSlip(pct === 50 ? `${whole}/2` : `${whole}/10`),
        {
          id: "percent-as-multiplier",
          answer: String(pct * whole),
          diagnosis: `The percent was used as a whole-number factor. $${pct}\\%$ means $${pct}/100$, so $${pct}\\%$ of $${whole}$ is $${part}$.`,
        },
      ],
    );
  }

  function percentMastery(rng: Rng): ProblemDraft {
    const bank = [
      { pct: 10, whole: 40, part: 4 },
      { pct: 10, whole: 80, part: 8 },
      { pct: 10, whole: 200, part: 20 },
      { pct: 20, whole: 40, part: 8 },
      { pct: 20, whole: 60, part: 12 },
      { pct: 20, whole: 150, part: 30 },
      { pct: 25, whole: 40, part: 10 },
      { pct: 25, whole: 80, part: 20 },
      { pct: 25, whole: 120, part: 30 },
      { pct: 40, whole: 50, part: 20 },
      { pct: 50, whole: 40, part: 20 },
      { pct: 50, whole: 90, part: 45 },
      { pct: 25, whole: 200, part: 50 },
    ] as const;
    const row = pick(rng, bank);
    const ans = String(row.whole);
    return attachMentor(
      "percent-missing-whole",
      {
        prompt: `$${row.part}$ is $${row.pct}\\%$ of what number?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [
          String(row.part),
          String(row.whole + row.part),
          String(row.whole + row.pct),
        ]),
        hint: `Divide the part by $${row.pct}\\%$, which means multiply by $100$ and divide by $${row.pct}$.`,
        steps: [
          `$${row.pct}\\%$ of the whole is $${row.part}$.`,
          `$${row.part} \\times 100 \\div ${row.pct} = ${row.whole}$.`,
        ],
        formatConstraint: "evaluated-integer",
        diagram: {
          kind: "tape-diagram",
          whole: "?",
          segments: [
            { size: row.pct, label: `${row.pct}%` },
            { size: 100 - row.pct, label: "rest" },
          ],
        },
      },
      [
        unevaluatedIntegerSlip(`${row.part}*100/${row.pct}`),
        {
          id: "copied-the-part",
          answer: String(row.part),
          diagnosis: `The part $${row.part}$ was reported as the whole. $${row.part}$ is $${row.pct}\\%$ of $${row.whole}$, so the whole is $${row.whole}$.`,
        },
      ],
    );
  }

  function percentChangeWarmup(rng: Rng): ProblemDraft {
    const price = pick(rng, [20, 30, 40, 50, 60, 80, 100]);
    const discount = price / 10;
    const sale = price - discount;
    const ans = String(sale);
    return attachMentor(
      "percent-off-ten",
      {
        prompt: `A $\\$${price}$ item is $10\\%$ off. What is the sale price?`,
        answer: ans,
        acceptableAnswers: [ans, `$${ans}`],
        choices: makeChoices(rng, ans, [String(discount), String(price - 10), String(price + discount)]),
        hint: "10% of the price is the price divided by 10. Subtract that discount.",
        steps: [
          `Discount amount $= 10\\% \\text{ of } ${price} = ${discount}$.`,
          `Sale price $= ${price} - ${discount} = ${sale}$.`,
        ],
        formatConstraint: "evaluated-decimal",
        diagram: {
          kind: "tape-diagram",
          whole: String(price),
          segments: [
            { size: 10, label: "10% off" },
            { size: 90, label: "pay" },
          ],
        },
      },
      [
        unevaluatedDecimalSlip(`${price}-${discount}`),
        {
          id: "reported-discount-amount",
          answer: String(discount),
          diagnosis: `That is the discount, not the sale price. $10\\%$ of $${price}$ is $${discount}$. Subtract it from $${price}$ to get $${sale}$.`,
        },
      ],
    );
  }

  function percentChangeMastery(rng: Rng): ProblemDraft {
    const price = pick(rng, [40, 60, 80, 120]);
    const pct = pick(rng, [10, 20, 25, 50]);
    const increase = (price * pct) / 100;
    const next = price + increase;
    const ans = String(next);
    return attachMentor(
      "percent-increase",
      {
        prompt: `A $\\$${price}$ item increases by $${pct}\\%$. What is the new price?`,
        answer: ans,
        acceptableAnswers: [ans, `$${ans}`],
        choices: makeChoices(rng, ans, [String(increase), String(price - increase), String(price * pct)]),
        hint: `Find $${pct}\\%$ of $${price}$, then add it to $${price}$.`,
        steps: [
          `Increase amount $= ${pct}\\% \\text{ of } ${price} = ${increase}$.`,
          `New price $= ${price} + ${increase} = ${next}$.`,
        ],
        formatConstraint: "evaluated-decimal",
        diagram: {
          kind: "tape-diagram",
          whole: String(price),
          segments: [
            { size: 100, label: "original" },
            { size: pct, label: "increase" },
          ],
        },
      },
      [
        unevaluatedDecimalSlip(`${price}+${increase}`),
        {
          id: "reported-increase-amount",
          answer: String(increase),
          diagnosis: `That is the increase, not the new price. $${pct}\\%$ of $${price}$ is $${increase}$. Add it to $${price}$ to get $${next}$.`,
        },
      ],
    );
  }

  function wordWarmup(rng: Rng): ProblemDraft {
    const speed = pick(rng, [8, 12, 15, 20, 25, 30, 45]);
    const hours = pick(rng, [2, 3, 4, 5]);
    const distance = speed * hours;
    const ans = String(distance);
    return attachMentor(
      "rate-times-time",
      {
        prompt: `A van drives at $${speed}$ miles per hour. How many miles does it travel in $${hours}$ hours?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [
          String(speed + hours),
          String(speed * (hours - 1)),
          String(distance + speed),
        ]),
        hint: "Distance = speed × time.",
        steps: [
          `Each hour covers $${speed}$ miles.`,
          `In $${hours}$ hours the van covers $${speed} \\times ${hours} = ${distance}$ miles.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: `${speed} mph`,
          segments: Array.from({ length: hours }, () => ({ size: 1, label: "hour" })),
        },
        formatConstraint: "evaluated-integer",
      },
      [
        unevaluatedIntegerSlip(`${speed}*${hours}`),
        {
          id: "added-rate-and-time",
          answer: String(speed + hours),
          diagnosis:
            "The speed and the hours were added together. Distance is found by multiplying the speed per hour by the number of hours.",
        },
      ],
    );
  }

  function wordMastery(rng: Rng): ProblemDraft {
    const per = randInt(rng, 2, 6);
    let flat = randInt(rng, 2, 9);
    if (flat === per) flat = per + 1;
    const answer = formatLinear(per, flat);
    const swapped = formatLinear(flat, per);
    const extraConstant = formatLinear(per, flat + per);
    const extraCoeff = formatLinear(per + 1, flat);
    return attachMentor(
      "linear-cost-model",
      {
        prompt: `A taxi charges a flat $\\$${flat}$ plus $\\$${per}$ per mile. Which expression gives the cost of an $x$-mile ride?`,
        answer,
        acceptableAnswers: [answer, answer.replace(/\s+/g, "")],
        choices: makeChoices(rng, answer, [swapped, extraConstant, extraCoeff]),
        hint: "The per-mile price is the coefficient of $x$. The flat fee is the constant.",
        steps: [
          `The per-mile charge $${per}$ is the coefficient of $x$.`,
          `The flat fee $${flat}$ is added once: $${answer}$.`,
        ],
        diagram: {
          kind: "tape-diagram",
          whole: "cost",
          segments: [
            { size: flat, label: "flat" },
            { size: per, label: "per mile" },
          ],
        },
      },
      [
        {
          id: "swapped-flat-and-rate",
          answer: swapped,
          diagnosis:
            "The flat fee and the per-mile rate swapped places. The per-mile rate multiplies $x$, while the flat fee is added once as the constant.",
        },
      ],
    );
  }

  function placeValueExpanded(rng: Rng): ProblemDraft {
    const width = rng() < 0.5 ? 3 : 4;
    const zeroCount = width === 4 && rng() < 0.5 ? 2 : 1;
    const zeroAt = new Set<number>();
    const slots = [1, 2, 3].slice(0, width - 1);
    for (let i = slots.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const current = slots[i]!;
      slots[i] = slots[j]!;
      slots[j] = current;
    }
    for (const slot of slots.slice(0, zeroCount)) zeroAt.add(slot);
    const nonzero = distinctDigits(rng, width - zeroCount);
    const digits: number[] = [];
    let cursor = 0;
    for (let i = 0; i < width; i += 1) {
      digits.push(zeroAt.has(i) ? 0 : nonzero[cursor++]!);
    }
    const placeValues = width === 4 ? [1000, 100, 10, 1] : [100, 10, 1];
    const placeNames = width === 4
      ? ["Thousands", "Hundreds", "Tens", "Ones"]
      : ["Hundreds", "Tens", "Ones"];
    let n = 0;
    const terms: string[] = [];
    const steps: string[] = [];
    for (let i = 0; i < width; i += 1) {
      const digit = digits[i]!;
      const place = placeValues[i]!;
      n += digit * place;
      if (digit === 0) {
        steps.push(`${placeNames[i]}: $0$ (skip).`);
        continue;
      }
      const value = digit * place;
      terms.push(String(value));
      steps.push(
        `${placeNames[i]}: $${digit} \\times ${latexInt(place)} = ${latexInt(value)}$.`,
      );
    }
    const answer = terms.join(" + ");
    steps.push(`Combine the non-zero places: $${answer}$.`);
    const collapsed = String(n);
    const partial =
      terms.length >= 3
        ? [
            ...terms.slice(0, -2),
            String(Number(terms[terms.length - 2]) + Number(terms[terms.length - 1])),
          ].join(" + ")
        : `${terms[0]} + ${terms[0]}`;
    const shifted = [String(Number(terms[0]) / 10), ...terms.slice(1)].join(" + ");
    return {
      patternId: "place-value-expanded",
      prompt: `Write $${latexInt(n)}$ in expanded form.`,
      answer,
      acceptableAnswers: [answer],
      choices: makeChoices(rng, answer, [collapsed, partial, shifted, terms[0]!]),
      formatConstraint: "place-sum",
      hint: "Skip every zero. Multiply each other digit by its place, then add those values.",
      steps,
      mistakePatterns: [
        {
          id: "collapsed-expanded-form",
          answer: collapsed,
          diagnosis:
            "The digits were collapsed into a single whole number instead of a sum of place values. Expanded form keeps each non-zero place written as its own addend.",
        },
      ],
    };
  }

  function equivalentNumeratorCore(rng: Rng): ProblemDraft {
    const rows: readonly (readonly [number, number, number])[] = [
      [3, 4, 5],
      [2, 3, 6],
      [3, 5, 4],
      [1, 2, 8],
      [2, 5, 4],
      [5, 6, 3],
      [3, 8, 3],
      [4, 5, 4],
      [5, 8, 2],
      [7, 10, 2],
    ];
    const row = pick(rng, rows);
    const n = row[0];
    const d = row[1];
    const k = row[2];
    const target = d * k;
    const numerator = n * k;
    const ans = String(numerator);
    return attachMentor(
      "equivalent-numerator",
      {
        prompt: `What numerator makes $\\frac{?}{${target}} = \\frac{${n}}{${d}}$?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: makeChoices(rng, ans, [String(n), String(target), String(n * d), String(numerator + d)]),
        formatConstraint: "evaluated-integer",
        hint: `$${d} \\times ${k} = ${target}$, so multiply the numerator by $${k}$ as well.`,
        steps: [
          `The denominator grew by a factor of $${k}$: $${d} \\times ${k} = ${target}$.`,
          `Multiply the numerator by the same factor: $${n} \\times ${k} = ${numerator}$.`,
        ],
        diagram: {
          kind: "fraction-bar",
          bars: [{ parts: d, filled: n }],
        },
      },
      [
        unevaluatedIntegerSlip(`${n}*${k}`),
        {
          id: "copied-numerator",
          answer: String(n),
          diagnosis:
            "The original numerator was copied onto the new denominator. The denominator was multiplied by a factor, so the numerator has to be multiplied by that same factor.",
        },
      ],
    );
  }

  const ramps: Record<string, FoundationsRamp> = {
    "place-value": { warmup: placeValueWarmup, mastery: placeValueMastery },
    "multi-digit-ops": { warmup: multiDigitWarmup, mastery: multiDigitMastery },
    "factors-multiples": { warmup: factorsWarmup, mastery: factorsMastery },
    "integers-negatives": { warmup: integersWarmup, mastery: integersMastery },
    "fraction-meaning": { warmup: fractionMeaningWarmup, mastery: fractionMeaningMastery },
    "fraction-mul-div": { warmup: fractionMulWarmup, mastery: fractionDivMastery },
    "decimal-place-ops": { warmup: decimalWarmup, mastery: decimalMastery },
    "fractions-decimals-conv": {
      warmup: fractionToDecimalWarmup,
      mastery: decimalToFractionMastery,
    },
    "ratios-rates": { warmup: ratiosWarmup, mastery: ratiosMastery },
    proportions: { warmup: proportionsWarmup, mastery: proportionsMastery },
    "percent-basics": { warmup: percentWarmup, mastery: percentMastery },
    "percent-change": { warmup: percentChangeWarmup, mastery: percentChangeMastery },
    "word-problem-modeling": { warmup: wordWarmup, mastery: wordMastery },
  };

  return {
    ramps,
    forced: {
      "place-value-expanded": placeValueExpanded,
      "equivalent-numerator": equivalentNumeratorCore,
    },
  };
}
