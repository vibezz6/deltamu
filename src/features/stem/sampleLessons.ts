// Bundled sample MATH lessons — the content that drives the deep-work player
// for the foundation (no backend required). Ported from the Vite app's
// stemLessons (v1.0.0-vite, focus == "math"). The DB holds the full catalog;
// these few lessons stay bundled so the loop is screenshot-able offline and the
// e2e can boot a real lesson.
//
// Each lesson is keyed by `slug`. Where a representative lesson lines up with a
// seeded lesson slug (see supabase/migrations/0004_seed_math.sql) we reuse that
// slug, so the player renders for /learn/<seeded-slug> AND persistence can
// resolve the matching DB lesson + problems by slug.

import { ENGLISH_SAMPLE_LESSONS } from "./sampleEnglish";
import { PREP_SITTINGS } from "./prep";
import { SIZE_THE_BOOK_LESSONS } from "./sizeTheBook";
import { ADULT_MONEY_LESSONS } from "./adultMoney";
import { ODDS_LIFE_LESSONS } from "./oddsLife";
import { LIFE_MATH_LESSONS } from "./lifeMath";

const EXTRA_MATH_LESSONS = [
  ...PREP_SITTINGS,
  ...SIZE_THE_BOOK_LESSONS,
  ...ADULT_MONEY_LESSONS,
  ...ODDS_LIFE_LESSONS,
  ...LIFE_MATH_LESSONS,
];

/**
 * A practice or "you try" item.
 *
 * May be a plain string (when no canonical solution exists) or an object
 * carrying its own worked solution. The object form is preferred: it makes the
 * feedback half of think→answer→feedback real.
 */
export type PracticeItem =
  | string
  | {
      prompt: string;
      /** Canonical worked solution (may be omitted for open-ended prompts). */
      solution?: string;
      /** Why the solution works — the coaching layer. */
      explanation?: string;
    };

export interface WorkedExample {
  problem: string;
  solution: string;
  explanation: string;
}

export interface QuizItem {
  q: string;
  options: string[];
  correct: number;
  explain: string;
  /** Short tag for mistake classification, e.g. "signs", "order-of-ops". */
  topic?: string;
}

export interface NumberLineSpec {
  kind: "numberline";
  min: number;
  max: number;
  marks?: { at: number; label?: string; tone?: "accent" | "muted" }[];
  segment?: { from: number; to: number };
}

export interface FractionBarSpec {
  kind: "fractionbar";
  parts: number;
  filled: number;
}

export interface PercentGridSpec {
  kind: "percentgrid";
  percent: number;
}

export interface RectangleSpec {
  kind: "rectangle";
  w: number;
  h: number;
  wLabel?: string;
  hLabel?: string;
  /** Optional label drawn in the interior, such as an area expression. */
  areaLabel?: string;
}

export interface AngleSpec {
  kind: "angle";
  degrees: number;
  label?: string;
}

export interface CircleSpec {
  kind: "circle";
  radius: number;
  label?: string;
  /** Optional arc or diameter highlight */
  highlight?: "arc" | "diameter";
}

export interface CoordinateSpec {
  kind: "coordinate";
  points?: { x: number; y: number; label?: string }[];
  label?: string;
  /** Segments in the same coordinate units as the points. */
  segments?: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    tone?: "accent" | "ink";
  }[];
  /** Equal-scale window. When omitted, the original centered grid is used. */
  window?: { minX: number; maxX: number; minY: number; maxY: number };
}

export type TransversalCorner =
  | "upper-ne"
  | "upper-nw"
  | "upper-se"
  | "upper-sw"
  | "lower-ne"
  | "lower-nw"
  | "lower-se"
  | "lower-sw";

export interface TransversalSpec {
  kind: "transversal";
  /** Acute angle between the transversal and the parallels. */
  degrees: number;
  given: TransversalCorner;
  ask: TransversalCorner;
}

export interface SimilarTrianglesSpec {
  kind: "similar";
  leftBase: string;
  leftHeight: string;
  rightBase: string;
  rightHeight: string;
}

export interface PrismSpec {
  kind: "prism";
  length: string;
  width: string;
  height: string;
}

export interface CylinderSpec {
  kind: "cylinder";
  radius: string;
  height: string;
}

export interface RightTriangleSpec {
  kind: "right-triangle";
  adjacent: string;
  opposite: string;
  hypotenuse: string;
  angle?: string;
}

/** General triangle: angle sum, exterior angle, altitude, or a right triangle. */
export interface TriangleSpec {
  kind: "triangle";
  angles?: {
    top?: string;
    left?: string;
    right?: string;
  };
  exteriorAngle?: string;
  sides?: {
    base?: string;
    left?: string;
    right?: string;
  };
  altitude?: string;
  rightAngle?: boolean;
  ariaLabel?: string;
}

export interface StackDollarsSpec {
  kind: "stackdollars";
  units: number;
  unitDollars: number;
  cap: number;
  rejectDollars?: number;
}

export interface RBarSpec {
  kind: "rbar";
  lossR: number;
  winR: number;
}

export interface UnitCircleSpec {
  kind: "unit-circle";
  /** Standard-position angle in degrees. Drawn clamped to [0, 360]. */
  degrees: number;
  /** Vertical coordinate. Omit when sine is the asked-for answer. */
  sineLabel?: string;
  /** Horizontal coordinate. Omit when cosine is the asked-for answer. */
  cosineLabel?: string;
  /**
   * Numeric sine and cosine text. Labels render when this is not false.
   * Practice problems omit the labels or pass false.
   */
  showLabels?: boolean;
}

export interface ParabolaSpec {
  kind: "parabola";
  a: number;
  b: number;
  c: number;
  /** Roots plotted on the horizontal axis, with or without numeric text. */
  roots?: number[];
  vertexX?: number;
  vertexY?: number;
  /**
   * Numeric root and vertex text. Learn examples pass true. Practice passes
   * false so the plotted points do not spell the answer. Defaults to false.
   */
  showLabels?: boolean;
}

export interface VectorSpec {
  kind: "vector";
  u: number;
  v: number;
  u2?: number;
  v2?: number;
  label?: string;
  label2?: string;
}

export interface IntegralAreaSpec {
  kind: "integral-area";
  /** Lower bound. Swapped with `to` when the interval runs backwards. */
  from: number;
  to: number;
  /** Nonnegative integer power of x. */
  power: number;
  /** Leading coefficient. Defaults to 1. */
  coeff?: number;
}

/** Foundational number line. Distinct from the legacy `numberline` spec. */
export interface NumberLineFigureSpec {
  kind: "number-line";
  min: number;
  max: number;
  step?: number;
  /** Mark the origin when it sits on the line. */
  zero?: boolean;
  points?: { at: number; label?: string }[];
  hop?: { from: number; to: number; label?: string };
}

/**
 * One or two equal-width bars. `parts` is the real partition count
 * (supported through 36). Filled cells never widen the partition.
 */
export interface FractionBarFigureSpec {
  kind: "fraction-bar";
  bars: Array<{ parts: number; filled: number; label?: string }>;
}

export interface TapeDiagramSpec {
  kind: "tape-diagram";
  whole?: string;
  segments: Array<{ size: number; label?: string }>;
  compare?: string;
}

export type TeachVisualSpec =
  | NumberLineSpec
  | FractionBarSpec
  | NumberLineFigureSpec
  | FractionBarFigureSpec
  | TapeDiagramSpec
  | PercentGridSpec
  | RectangleSpec
  | AngleSpec
  | CircleSpec
  | CoordinateSpec
  | TransversalSpec
  | SimilarTrianglesSpec
  | PrismSpec
  | CylinderSpec
  | RightTriangleSpec
  | TriangleSpec
  | StackDollarsSpec
  | RBarSpec
  | UnitCircleSpec
  | ParabolaSpec
  | VectorSpec
  | IntegralAreaSpec;

export interface TeachBeat {
  /** Optional short label for this beat. */
  title?: string;
  /** The teaching sentence(s) for this beat. */
  body: string;
  /** A tiny worked micro-example: problem → result. */
  example?: { problem: string; result: string };
  /** Optional one-line "the point" takeaway. */
  takeaway?: string;
  /** Optional inline visual (number line or fraction bar) for the beat. */
  visual?: TeachVisualSpec;
}

export interface PureLesson {
  id: string;
  /** Stable URL slug — maps to the seeded DB lesson slug where reasonable. */
  slug: string;
  focus: "math" | "english" | "cs" | "science";
  nodeId?: string;
  title: string;
  hook: string;
  concept: string;
  /** Progressive teaching beats (preferred). Falls back to a single beat from `concept`. */
  teach?: TeachBeat[];
  workedExamples: WorkedExample[];
  tryIt: PracticeItem[];
  practice: PracticeItem[];
  pitfalls: string[];
  reflectPrompt: string;
  quiz: QuizItem[];
}

// ── Helpers: normalize PracticeItem so consumers never branch on the shape ──

export function practicePrompt(item: PracticeItem): string {
  return typeof item === "string" ? item : item.prompt;
}

export function practiceSolution(item: PracticeItem): string | undefined {
  return typeof item === "string" ? undefined : item.solution;
}

export function practiceExplanation(item: PracticeItem): string | undefined {
  return typeof item === "string" ? undefined : item.explanation;
}

export const SAMPLE_LESSONS: PureLesson[] = [
  {
    id: "stem-math-m1a",
    slug: "integers-absolute-value",
    focus: "math",
    nodeId: "m1",
    title: "Absolute Value",
    hook: "Distance does not care which way you walked. |-9| is nine steps from zero, not a negative nine.",
    concept:
      "Absolute value |x| is the distance from zero on the number line — always zero or positive. Integers are the stepping stones on that line: ...-2, -1, 0, 1, 2...",
    teach: [
      {
        title: "Distance from zero",
        body: "The bars |x| ask how far a number sits from zero. Distance is never negative, so |x| is always zero or positive. |-9| is 9.",
        example: { problem: "$|-9|$", result: "$9$" },
        takeaway: "The bars ask how far — not which side.",
        visual: {
          kind: "numberline",
          min: -10,
          max: 2,
          marks: [{ at: -9, label: "-9", tone: "accent" }],
          segment: { from: -9, to: 0 },
        },
      },
      {
        title: "Integers are the steps",
        body: "Integers are whole numbers and their negatives — the marks on that line. No fractions, just steps left and right of zero.",
        example: { problem: "-2, 0, 7", result: "all integers" },
      },
      {
        title: "Same distance, both sides",
        body: "|-4| and |4| are both 4. The two numbers sit equally far from zero, on opposite sides.",
        example: { problem: "$|-4| = |4|$", result: "$4 = 4$" },
      },
    ],
    workedExamples: [
      {
        problem: "What is $|-15| + |4|$ ?",
        solution: "$15 + 4 = 19$",
        explanation:
          "Absolute value ignores sign. $|-15|$ means 15 units from 0. Then add the positive 4.",
      },
      {
        problem: "Simplify: $-12 + 7 - (-3)$",
        solution: "$-12 + 7 + 3 = -2$",
        explanation:
          "Subtracting a negative is adding. Start at -12, add 7 (go right to -5), then add 3 (to -2). Distance from zero is 2, but sign is negative.",
      },
      {
        problem: "Evaluate: $-3 \\times (4 - 7)$",
        solution: "$-3 \\times (-3) = 9$",
        explanation:
          "Inside parens first: 4-7 = -3. Negative times negative = positive. Think: three groups of negative 3 is positive 9.",
      },
    ],
    tryIt: [
      {
        prompt: "Compute $|-8| - 5$. Say out loud what absolute value does.",
        solution: "$8 - 5 = 3$",
        explanation:
          "$|-8|$ is the distance from 0 to -8, which is 8. Then subtract 5: $8 - 5 = 3$. Absolute value turns the inside non-negative first, before any other operation.",
      },
      {
        prompt: "Simplify $-5 + (-3) - (-2)$. Draw a number line if helpful.",
        solution: "$-5 - 3 + 2 = -6$",
        explanation:
          "Adding a negative moves left: -5 + (-3) = -8. Subtracting a negative flips to adding: -8 - (-2) = -8 + 2 = -6. The sign flip on subtracting a negative is the whole game.",
      },
    ],
    practice: [
      {
        prompt: "Evaluate: $|-12| - |5|$. What does each bar mean on the number line?",
        solution: "$12 - 5 = 7$",
        explanation:
          "|-12| is the distance from 0 to -12, which is 12. |5| is 5. Then subtract: 12 − 5 = 7. Absolute value first, then the outer operation.",
      },
      {
        prompt: "Simplify: $18 / 3 + 4 \\times (-2)$",
        solution: "$6 + (-8) = -2$",
        explanation:
          "Order of operations: division and multiplication first. 18/3 = 6, 4×(-2) = -8. Then add: 6 + (-8) = -2. A very common slip is to add 18+4 first.",
      },
      {
        prompt: "What is the distance between $-4$ and $6$ on the number line?",
        solution: "$|6 - (-4)| = |10| = 10$",
        explanation:
          "Distance is always non-negative, so take the absolute value of the difference: $|6 - (-4)| = |10| = 10$. Equivalently $|-4 - 6| = |-10| = 10$.",
      },
      {
        prompt: "True or false: |x| is always ≥ 0. Give an example.",
        solution: "True. e.g. |0| = 0, |-9| = 9, |7| = 7.",
        explanation:
          "Absolute value is a distance, and distance is never negative. The only way |x| = 0 is when x = 0 itself.",
      },
    ],
    pitfalls: [
      "Forgetting that subtracting negative = add positive (sign flip error).",
      "Treating | -x | as -|x| (absolute value never makes negative).",
      "Ignoring order: multiplication/division before add/sub.",
    ],
    reflectPrompt:
      "In your own words (jot like pencil on paper): What is absolute value and why does the sign disappear? Give one real-world example where you need it.",
    quiz: [
      {
        q: "$|-9|$ equals?",
        options: ["-9", "9", "0", "18"],
        correct: 1,
        explain: "Absolute value is distance from zero: 9.",
        topic: "absolute-value",
      },
      {
        q: "$-4 + 6 - (-2) =$ ?",
        options: ["0", "4", "8", "-8"],
        correct: 1,
        explain: "$-4 + 6 = 2$, minus negative two = add 2 → $4$.",
        topic: "signs",
      },
    ],
  },
  {
    id: "stem-math-m2",
    slug: "number-line-negatives",
    focus: "math",
    nodeId: "m2",
    title: "Negative Numbers & the Number Line",
    hook: "Temperatures below zero, elevations below sea level, money owed — negatives are everywhere. The number line turns 'which is bigger?' into 'which is further right?'",
    concept:
      "Negative numbers sit to the left of zero; the further left, the smaller. The number further right is greater. Adding moves right, subtracting moves left — so adding a negative moves left and subtracting a negative moves right.",
    teach: [
      {
        title: "Left is less",
        body: "Negatives sit to the left of zero. Further left is smaller. Further right is always greater.",
        example: { problem: "$-5$ vs $-2$", result: "$-2$ is greater" },
        takeaway: "Closer to zero is larger when both are negative.",
        visual: {
          kind: "numberline",
          min: -7,
          max: 2,
          marks: [
            { at: -5, label: "-5" },
            { at: -2, label: "-2", tone: "accent" },
          ],
        },
      },
      {
        title: "Adding a negative moves left",
        body: "Adding slides you right; adding a negative is the same as subtracting. Move left.",
        example: { problem: "$5 + (-8)$", result: "$-3$" },
        takeaway: "Plus a minus is just minus.",
      },
      {
        title: "Subtracting a negative flips",
        body: "Subtracting a negative is adding. The extra minus reverses the move, so you go right.",
        example: { problem: "$3 - (-4)$", result: "$7$" },
        takeaway: "Minus a minus becomes plus.",
      },
    ],
    workedExamples: [
      {
        problem: "Which is greater: $-7$ or $-3$?",
        solution: "$-3$",
        explanation:
          "$-3$ sits to the right of $-7$, so it is greater. With negatives, closer to zero is larger.",
      },
      {
        problem: "Order least to greatest: $2$, $-5$, $0$, $-1$",
        solution: "$-5,\\ -1,\\ 0,\\ 2$",
        explanation:
          "Read left to right on the line: $-5$ is furthest left, then $-1$, then $0$, then $2$.",
      },
      {
        problem: "Compute $-2 - 5$",
        solution: "$-7$",
        explanation: "Start at $-2$ and move $5$ left (subtracting). You land on $-7$.",
      },
    ],
    tryIt: [
      {
        prompt: "Place $-4$, $1$, and $-1$ on a number line, then list them from least to greatest.",
        solution: "$-4,\\ -1,\\ 1$",
        explanation: "Furthest left first: $-4$, then $-1$, then $1$.",
      },
      {
        prompt: "Which is colder: $-8^\\circ$ or $-2^\\circ$? Explain with the number line.",
        solution: "$-8^\\circ$ is colder.",
        explanation: "$-8$ is further left than $-2$, so it is the smaller (colder) value.",
      },
    ],
    practice: [
      {
        prompt: "Fill in $<$ or $>$: $-6$ ___ $-9$",
        solution: "$-6 > -9$",
        explanation: "$-6$ is to the right of $-9$, so it is greater.",
      },
      {
        prompt: "Compute: $-3 + 8$",
        solution: "$5$",
        explanation: "Start at $-3$, move $8$ right: you land on $5$.",
      },
      {
        prompt: "Compute: $4 - 9$",
        solution: "$-5$",
        explanation: "Start at $4$, move $9$ left: you land on $-5$.",
      },
    ],
    pitfalls: [
      "Thinking $-9$ is greater than $-6$ because $9 > 6$ — with negatives it is the reverse.",
      "Forgetting that subtracting moves you left, not right.",
      "Confusing 'closer to zero' with 'smaller' for negatives (closer to zero means larger).",
    ],
    reflectPrompt:
      "In your own words, why is $-3$ greater than $-7$? Describe a real situation (temperature, money) where this ordering matters.",
    quiz: [
      {
        q: "Which number is the greatest?",
        options: ["$-12$", "$-3$", "$-7$", "$-20$"],
        correct: 1,
        explain: "Greatest sits furthest right; $-3$ is closest to zero.",
        topic: "compare-negatives",
      },
      {
        q: "$-5 + 9 =$ ?",
        options: ["$-14$", "$4$", "$14$", "$-4$"],
        correct: 1,
        explain: "Start at $-5$ and move $9$ right: you land on $4$.",
        topic: "add-negatives",
      },
      {
        q: "Which ordering goes from least to greatest?",
        options: [
          "$-4,\\ -1,\\ 0,\\ 2$",
          "$0,\\ -1,\\ -4,\\ 2$",
          "$-1,\\ -4,\\ 0,\\ 2$",
          "$2,\\ 0,\\ -1,\\ -4$",
        ],
        correct: 0,
        explain: "Least is furthest left: $-4$, then $-1$, then $0$, then $2$.",
        topic: "order-negatives",
      },
    ],
  },
  {
    id: "stem-math-m3",
    slug: "fraction-operations",
    focus: "math",
    nodeId: "m3",
    title: "Fraction Operations: Multiply, Divide & Combine",
    hook: "Once you can add fractions, multiplication and division unlock real problem-solving — scaling recipes, splitting bills, working with rates. These operations are simpler than addition if you know the trick.",
    concept:
      "Multiplying fractions: multiply numerators together, multiply denominators together (a/b × c/d = ac/bd). Simplify early if you can. Dividing fractions: flip the second fraction upside down (the reciprocal) and multiply: a/b ÷ c/d = a/b × d/c. Mixed numbers should be converted to improper fractions first (2 1/3 = 7/3).",
    teach: [
      {
        title: "Multiply straight across",
        body: "To multiply fractions, multiply the numerators together and the denominators together: a/b × c/d = ac/bd. No common denominator needed.",
        example: { problem: "$\\frac{2}{3} \\times \\frac{4}{5}$", result: "$\\frac{8}{15}$" },
        takeaway: "Cross-cancel before you multiply to keep the numbers small.",
        visual: { kind: "fractionbar", parts: 3, filled: 2 },
      },
      {
        title: "Divide = flip and multiply",
        body: "To divide by a fraction, flip the second one (its reciprocal) and multiply. Division is really asking how many of the second fit into the first.",
        example: { problem: "$\\frac{3}{4} \\div \\frac{2}{3}$", result: "$\\frac{3}{4} \\times \\frac{3}{2} = \\frac{9}{8}$" },
        takeaway: "Only the second fraction flips.",
      },
      {
        title: "Mixed numbers first",
        body: "Turn any mixed number into an improper fraction before you multiply or divide — otherwise the flip breaks.",
        example: { problem: "$2\\tfrac{1}{3}$", result: "$\\frac{7}{3}$" },
      },
    ],
    workedExamples: [
      {
        problem: "Multiply: $\\frac{2}{3} \\times \\frac{4}{5}$",
        solution: "$\\frac{8}{15}$",
        explanation:
          "Straight across: 2×4 = 8 for numerator, 3×5 = 15 for denominator. Already simplified since 8 and 15 share no common factors.",
      },
      {
        problem: "Divide: $\\frac{3}{4} \\div \\frac{2}{3}$",
        solution: "$\\frac{9}{8}$ or $1\\tfrac{1}{8}$",
        explanation:
          "Keep 3/4, flip 2/3 to 3/2, then multiply: 3/4 × 3/2 = 9/8. That's one whole and one-eighth. The 'flip and multiply' works because division asks 'how many of the second fit into the first?'",
      },
      {
        problem: "Simplify first: $\\frac{6}{10} \\times \\frac{5}{9}$",
        solution: "$\\frac{1}{3}$",
        explanation:
          "Don't multiply huge numbers! Cross-cancel: 6 and 9 share factor 3 (becomes 2/3), 10 and 5 share factor 5 (becomes 2/1). So: 2/2 × 1/3 = 1/3. Crossing off before multiplying saves time.",
      },
      {
        problem: "Compute: $1\\tfrac{1}{2} \\div \\frac{2}{5}$",
        solution: "$\\frac{15}{4}$ or $3\\tfrac{3}{4}$",
        explanation:
          "Convert 1 1/2 to improper: (1×2 + 1)/2 = 3/2. Flip 2/5 to 5/2. Multiply: 3/2 × 5/2 = 15/4 = 3 3/4. Always convert mixed numbers first — otherwise the flip breaks.",
      },
    ],
    tryIt: [
      "Write 2 3/4 as an improper fraction, then multiply by 1/2. Do it on paper step by step.",
      "Draw a rectangle, shade 3/4 of it, then shade 1/2 of the shaded part. What fraction of the whole did you shade? (This is 3/4 × 1/2 visually.)",
    ],
    practice: [
      "3/8 × 2/3 = ? (Simplify first.)",
      "5/6 ÷ 1/3 = ?",
      "2 1/4 × 2/3 = ?",
      "A recipe calls for 2/3 cup of flour. You want to make half the recipe. How much flour?",
      "You have 3/4 of a pizza left. Each serving is 1/8 of the whole pizza. How many servings?",
      "4/9 ÷ 2/3 = ? Express in simplest form.",
    ],
    pitfalls: [
      "Adding or subtracting denominators when you should be multiplying them.",
      "Forgetting to flip the second fraction (only the second one!) when dividing.",
      "Multiplying mixed numbers without converting to improper fractions first.",
      "Skipping cross-cancellation and getting huge numbers that are harder to simplify.",
    ],
    reflectPrompt:
      "Jot: Why does 'flip and multiply' work for division but not for addition? Use a real-world example (like splitting pizza or measuring ingredients).",
    quiz: [
      {
        q: "$\\frac{3}{5} \\times \\frac{2}{7} =$ ?",
        options: ["$\\frac{5}{12}$", "$\\frac{6}{35}$", "$\\frac{1}{6}$", "$\\frac{3}{35}$"],
        correct: 1,
        explain: "Multiply across: $3\\times 2=6$, $5\\times 7=35$ → $\\frac{6}{35}$.",
      },
      {
        q: "$\\frac{2}{3} \\div \\frac{4}{5} =$ ?",
        options: ["$\\frac{8}{15}$", "$\\frac{5}{6}$", "$\\frac{10}{12}$", "$\\frac{1}{2}$"],
        correct: 1,
        explain: "Flip $\\frac{4}{5}$ to $\\frac{5}{4}$, multiply: $\\frac{2}{3} \\times \\frac{5}{4} = \\frac{10}{12} = \\frac{5}{6}$.",
      },
      {
        q: "What is $\\frac{1}{2}$ of $\\frac{3}{4}$? (Think: multiply)",
        options: ["$\\frac{3}{8}$", "$\\frac{1}{3}$", "$\\frac{3}{6}$", "$\\frac{4}{6}$"],
        correct: 0,
        explain: "Of means multiply: $\\frac{1}{2} \\times \\frac{3}{4} = \\frac{3}{8}$.",
      },
    ],
  },
  {
    id: "stem-math-m4",
    slug: "percents-ratios",
    focus: "math",
    nodeId: "m4",
    title: "Percents, Ratios & Proportions",
    hook: "Percents and ratios are everywhere: sales tax, tips, interest rates, battery life, election polls, map scales. If you can handle proportions, you can cut through the noise in half the headlines.",
    concept:
      "A percent is a fraction out of 100: 25% = 25/100 = 1/4. A ratio compares two quantities (e.g. 3:2). A proportion says two ratios are equal (a/b = c/d). The key tool: cross-multiply (a×d = b×c). To find a percent of a number: multiply by the decimal form (15% of 80 = 0.15 × 80 = 12). To find what percent one number is of another: divide then multiply by 100 (what % of 50 is 12? 12/50 = 0.24 = 24%).",
    teach: [
      {
        title: "Percent = out of 100",
        body: "A percent is just a fraction over 100. To take a percent of a number, multiply by its decimal form.",
        example: { problem: "$15\\%$ of $80$", result: "$0.15 \\times 80 = 12$" },
        takeaway: "10% is easy to find first, then scale up.",
        visual: { kind: "percentgrid", percent: 15 },
      },
      {
        title: "Ratios & proportions",
        body: "A ratio compares two quantities (3:2). A proportion sets two ratios equal. When one piece is unknown, cross-multiply to solve.",
        example: { problem: "$\\dfrac{4}{1200} = \\dfrac{x}{2100}$", result: "$x = 7$" },
      },
      {
        title: "Percent of the original",
        body: "Percent off means you pay (100% − discount) of the original price, not of the sale price. Always check which whole the percent refers to.",
        example: { problem: "$80 after 20% off", result: "0.80x = 80, x = $100" },
        takeaway: "A 10% rise then a 10% drop does not return to the start.",
      },
    ],
    workedExamples: [
      {
        problem: "What is 30% of 200?",
        solution: "60",
        explanation:
          "30% = 0.30. 0.30 × 200 = 60. Or mentally: 10% of 200 is 20, so 30% is 3 × 20 = 60.",
      },
      {
        problem: "A jacket costs $80 after a 20% discount. What was the original price?",
        solution: "$100",
        explanation:
          "If 20% off, you paid 80% of original. 80% of x = 80 → 0.80x = 80 → x = 80/0.80 = 100. The discount was $20 off $100. Always think: 'percent of original' not 'percent off the discounted price.'",
      },
      {
        problem: "The ratio of boys to girls in a class is 3:5. There are 24 students total. How many boys?",
        solution: "9 boys",
        explanation:
          "Total parts = 3 + 5 = 8. Each part = 24 ÷ 8 = 3 students. Boys: 3 parts × 3 = 9. Always find the value of one part first.",
      },
      {
        problem: "If 4 gallons of paint cover 1,200 sq ft, how many gallons to cover 2,100 sq ft? Solve as a proportion.",
        solution: "7 gallons",
        explanation:
          "Set up: 4/1200 = x/2100. Cross-multiply: 4 × 2100 = 1200x → 8400 = 1200x → x = 7. The ratio of gallons to area stays constant.",
      },
    ],
    tryIt: [
      {
        prompt: "$30 is what percent of a $4000 book? Which whole are you using?",
        solution: "0.75% of the account",
        explanation:
          "30/4000 = 0.0075 = 0.75%. The whole is the book, not the nano. Same move as 15% of a $600 phone — percent of which whole.",
      },
      "Write the ratio 6:18 in simplest form. Then write it as a fraction and as a percent.",
    ],
    practice: [
      "What is 45% of 60?",
      "18 is what percent of 72?",
      "A recipe uses flour and sugar in a 4:1 ratio. If you use 2 cups of sugar, how much flour?",
      "If 3 out of every 20 students are left-handed, what percent is left-handed?",
      "A map scale says 1 inch = 10 miles. Two cities are 3.5 inches apart. How far in miles?",
      "You save $45 on a $300 item. What percent discount is that?",
    ],
    pitfalls: [
      "Adding or subtracting percents directly when they refer to different wholes (e.g. a 10% increase followed by a 10% decrease ≠ back to original).",
      "Forgetting that 'percent off' means you pay (100% - discount%) of the original.",
      "Setting up proportions backwards: make sure same units are in the same position on both sides.",
      "Confusing part/whole vs. whole/part when finding percentage.",
    ],
    reflectPrompt:
      "Jot: Think of a recent purchase or price you saw. How could you quickly estimate a 15% tip or a 20%-off sale in your head? Write your mental shortcut.",
    quiz: [
      {
        q: "$30 risk on a $4000 book. What percent of the book? What is the whole?",
        options: ["0.75% — the account", "30% — the nano", "2% — a round number", "15% of $600"],
        correct: 0,
        explain: "30/4000 = 0.75%. The whole is the book. 30% uses the wrong whole.",
      },
      {
        q: "A $50 shirt is on sale for $35. What percent discount?",
        options: ["15%", "25%", "30%", "35%"],
        correct: 2,
        explain: "Discount = $15. 15/50 = 0.30 = 30% off.",
      },
      {
        q: "If the ratio of cats to dogs is 2:3 and there are 20 cats, how many dogs?",
        options: ["30", "25", "15", "40"],
        correct: 0,
        explain: "2 parts = 20 cats, so 1 part = 10. Dogs: 3 parts = 30.",
      },
    ],
  },
];

/** All bundled sample lessons for a focus area, in catalog order. */
export function getLessonsForFocus(
  focus: "math" | "english" | "cs" | "science",
): PureLesson[] {
  return getSampleLessons().filter((l) => l.focus === focus);
}

/** All bundled sample lessons. English first, then math. */
export function getSampleLessons(): PureLesson[] {
  return [...ENGLISH_SAMPLE_LESSONS, ...SAMPLE_LESSONS];
}

/** Look up a bundled sample lesson by its slug, or null if none is bundled. */
export function getSampleLessonBySlug(slug: string): PureLesson | null {
  return (
    EXTRA_MATH_LESSONS.find((l) => l.slug === slug) ??
    getSampleLessons().find((l) => l.slug === slug) ??
    null
  );
}

export { ENGLISH_SAMPLE_LESSONS, ENGLISH_SAMPLE_SLUGS } from "./sampleEnglish";
